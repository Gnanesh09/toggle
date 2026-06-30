import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { GoogleGenAI } from "@google/genai";
import { adminDb } from "../firebaseAdmin";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const InsightStateAnnotation = Annotation.Root({
  communityId: Annotation<string>(),
  issueDescriptions: Annotation<string[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
  insight: Annotation<string>(),
});

async function fetchIssuesNode(state: typeof InsightStateAnnotation.State) {
  const descriptions: string[] = [];
  if (adminDb && state.communityId) {
    try {
      const snapshot = await adminDb.collection('issues')
        .where('communityId', '==', state.communityId)
        .orderBy('createdAt', 'desc')
        .limit(10)
        .get();
        
      snapshot.forEach(doc => {
        descriptions.push(doc.data().description || doc.data().title || 'Unknown issue');
      });
    } catch (e) {
      console.error("Insight fetch failed:", e);
    }
  }
  return { issueDescriptions: descriptions };
}

async function generateInsightNode(state: typeof InsightStateAnnotation.State) {
  try {
    if (state.issueDescriptions.length === 0) {
      return { insight: "No recent issues reported in this community." };
    }
    
    const prompt = `Analyze these recent civic issues from a community and provide a 2-3 sentence summary of the main problems and a suggested recommendation. Issues: \n- ${state.issueDescriptions.join('\n- ')}`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    
    return { insight: response.text || "Insight generation failed." };
  } catch (error) {
    console.error("Gemini insight generation failed:", error);
    return { insight: "AI analysis currently unavailable." };
  }
}

async function saveInsightNode(state: typeof InsightStateAnnotation.State) {
  if (adminDb && state.communityId && state.insight) {
    try {
      await adminDb.collection('communities').doc(state.communityId).update({
        latestInsight: state.insight,
        insightUpdatedAt: Date.now()
      });
    } catch (e) {
      console.error("Save insight failed:", e);
    }
  }
  return {};
}

const builder = new StateGraph(InsightStateAnnotation)
  .addNode("fetchIssues", fetchIssuesNode)
  .addNode("generateInsight", generateInsightNode)
  .addNode("saveInsight", saveInsightNode)
  
  .addEdge(START, "fetchIssues")
  .addEdge("fetchIssues", "generateInsight")
  .addEdge("generateInsight", "saveInsight")
  .addEdge("saveInsight", END);

const checkpointer = new MemorySaver();
export const communityInsightGraph = builder.compile({ checkpointer });
