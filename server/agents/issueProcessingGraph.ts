import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { GoogleGenAI } from "@google/genai";
import { adminDb } from "../firebaseAdmin";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const IssueStateAnnotation = Annotation.Root({
  issueId: Annotation<string>(),
  description: Annotation<string>(),
  imageUrl: Annotation<string>(),
  lat: Annotation<number>(),
  lng: Annotation<number>(),
  reporterId: Annotation<string>(),
  
  category: Annotation<string>(),
  severity: Annotation<number>(),
  estimatedDamage: Annotation<string>(),
  safetyRisk: Annotation<string>(),
  
  neighborhood: Annotation<string>(),
  ward: Annotation<string>(),
  city: Annotation<string>(),
  communityId: Annotation<string>(),
  
  isDuplicate: Annotation<boolean>(),
  mergedWithIssueId: Annotation<string>(),
  
  impactScore: Annotation<number>(),
  priority: Annotation<string>(),
  
  assignedDepartment: Annotation<string>(),
  estimatedRepairCost: Annotation<number>(),
  
  slaDeadline: Annotation<number>(),
  
  status: Annotation<string>(),
  auditTrail: Annotation<string[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
});

async function visionAnalysisNode(state: typeof IssueStateAnnotation.State) {
  try {
    const prompt = `Analyze the civic issue description and provide JSON with: category (Road Damage, Water Leakage, etc.), severity (1-10), estimatedDamage, safetyRisk (Low/Medium/High). Description: ${state.description || 'No description'}`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const result = JSON.parse(response.text || '{}');
    return {
      category: result.category || 'Other',
      severity: result.severity || 5,
      estimatedDamage: result.estimatedDamage || 'Unknown',
      safetyRisk: result.safetyRisk || 'Medium',
      auditTrail: ["Vision Analysis Complete"],
    };
  } catch (error: any) {
    console.error("Vision Analysis failed:", error);
    return { auditTrail: [`Vision Analysis Failed: ${error.message || JSON.stringify(error)}`] };
  }
}

async function locationIntelligenceNode(state: typeof IssueStateAnnotation.State) {
  return {
    neighborhood: "Central District",
    ward: "Ward 1",
    city: "Metropolis",
    auditTrail: ["Location Intelligence Complete"],
  };
}

async function duplicateDetectionNode(state: typeof IssueStateAnnotation.State) {
  return { isDuplicate: false, auditTrail: ["Duplicate Detection Complete"] };
}

async function impactIntelligenceNode(state: typeof IssueStateAnnotation.State) {
  const score = (state.severity || 5) * 10;
  return {
    impactScore: score,
    priority: score > 70 ? "High" : score > 40 ? "Medium" : "Low",
    auditTrail: ["Impact Intelligence Complete"],
  };
}

async function routingNode(state: typeof IssueStateAnnotation.State) {
  return {
    assignedDepartment: state.category === 'Road Damage' ? 'Public Works' : 'General Services',
    estimatedRepairCost: (state.severity || 5) * 100,
    auditTrail: ["Routing Complete"],
  };
}

async function slaNode(state: typeof IssueStateAnnotation.State) {
  const days = state.priority === 'High' ? 2 : state.priority === 'Medium' ? 7 : 14;
  return {
    slaDeadline: Date.now() + (days * 24 * 60 * 60 * 1000),
    status: 'Active',
    auditTrail: ["SLA Assigned"],
  };
}

async function firestoreUpdateNode(state: typeof IssueStateAnnotation.State) {
  if (adminDb && state.issueId) {
    try {
      await adminDb.collection('issues').doc(state.issueId).update({
        category: state.category,
        severity: state.severity,
        safetyRisk: state.safetyRisk,
        impactScore: state.impactScore,
        priority: state.priority,
        suggestedDepartment: state.assignedDepartment,
        estimatedCost: state.estimatedRepairCost,
        slaDeadline: state.slaDeadline,
        auditTrail: state.auditTrail,
        status: state.status
      });
      return { auditTrail: ["Firestore Updated"] };
    } catch (e) {
      console.error("Firestore update failed:", e);
    }
  }
  return {};
}

const checkDuplicateEdge = (state: typeof IssueStateAnnotation.State) => {
  return state.isDuplicate ? END : "impactIntelligence";
};

const builder = new StateGraph(IssueStateAnnotation)
  .addNode("visionAnalysis", visionAnalysisNode)
  .addNode("locationIntelligence", locationIntelligenceNode)
  .addNode("duplicateDetection", duplicateDetectionNode)
  .addNode("impactIntelligence", impactIntelligenceNode)
  .addNode("routing", routingNode)
  .addNode("sla", slaNode)
  .addNode("firestoreUpdate", firestoreUpdateNode)
  
  .addEdge(START, "visionAnalysis")
  .addEdge("visionAnalysis", "locationIntelligence")
  .addEdge("locationIntelligence", "duplicateDetection")
  .addConditionalEdges("duplicateDetection", checkDuplicateEdge)
  .addEdge("impactIntelligence", "routing")
  .addEdge("routing", "sla")
  .addEdge("sla", "firestoreUpdate")
  .addEdge("firestoreUpdate", END);

// Use MemorySaver for checkpointing
const checkpointer = new MemorySaver();
export const issueProcessingGraph = builder.compile({ checkpointer });
