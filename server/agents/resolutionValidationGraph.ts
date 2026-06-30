import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { GoogleGenAI } from "@google/genai";
import { adminDb } from "../firebaseAdmin";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const ResolutionValidationStateAnnotation = Annotation.Root({
  issueId: Annotation<string>(),
  originalImageUrl: Annotation<string>(),
  resolvedImageUrl: Annotation<string>(),
  
  // Model analysis
  isFixed: Annotation<boolean>(),
  confidence: Annotation<number>(),
  feedback: Annotation<string>(),
  
  // Final decision
  finalStatus: Annotation<string>(),
});

async function validateImagesNode(state: typeof ResolutionValidationStateAnnotation.State) {
  try {
    const prompt = `Compare the original issue image and the resolved image. Determine if the issue is actually fixed. Output JSON: { "isFixed": true/false, "confidence": 0-100, "feedback": "reasoning" }.`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const result = JSON.parse(response.text || '{}');
    return {
      isFixed: result.isFixed || false,
      confidence: result.confidence || 0,
      feedback: result.feedback || "Unable to determine",
    };
  } catch (error) {
    console.error("Validation failed:", error);
    return { isFixed: false, confidence: 0, feedback: "Error during validation" };
  }
}

async function updateStatusNode(state: typeof ResolutionValidationStateAnnotation.State) {
  const finalStatus = state.isFixed ? 'Resolved' : 'Reopened';
  
  if (adminDb && state.issueId) {
    await adminDb.collection('issues').doc(state.issueId).update({
      status: finalStatus,
      resolutionFeedback: state.feedback,
      resolutionConfidence: state.confidence
    });
  }
  
  return { finalStatus };
}

const checkValidationEdge = (state: typeof ResolutionValidationStateAnnotation.State) => {
  return state.isFixed ? "updateStatus" : "updateStatus"; 
};

const builder = new StateGraph(ResolutionValidationStateAnnotation)
  .addNode("validateImages", validateImagesNode)
  .addNode("updateStatus", updateStatusNode)
  
  .addEdge(START, "validateImages")
  .addConditionalEdges("validateImages", checkValidationEdge)
  .addEdge("updateStatus", END);

const checkpointer = new MemorySaver();
export const resolutionValidationGraph = builder.compile({ checkpointer });
