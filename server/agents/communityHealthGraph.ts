import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const CommunityHealthStateAnnotation = Annotation.Root({
  communityId: Annotation<string>(),
  
  activeIssues: Annotation<number>(),
  resolvedIssues: Annotation<number>(),
  totalMembers: Annotation<number>(),
  
  newHealthScore: Annotation<number>(),
  statusMessage: Annotation<string>(),
});

async function gatherMetricsNode(state: typeof CommunityHealthStateAnnotation.State) {
  let active = 0;
  let resolved = 0;
  let members = 0;
  
  if (adminDb && state.communityId) {
    try {
      const commRef = adminDb.collection('communities').doc(state.communityId);
      const commDoc = await commRef.get();
      if (commDoc.exists) {
        const data = commDoc.data();
        members = data?.totalMembers || 0;
        resolved = data?.resolvedReports || 0;
        active = (data?.totalReports || 0) - resolved;
      }
    } catch (e) {
      console.error("Gather metrics failed:", e);
    }
  }
  return { activeIssues: active, resolvedIssues: resolved, totalMembers: members };
}

async function calculateHealthNode(state: typeof CommunityHealthStateAnnotation.State) {
  // Simple formula: base 100, -5 for active issue, +2 for resolved issue
  let score = 100;
  score -= (state.activeIssues || 0) * 5;
  score += (state.resolvedIssues || 0) * 2;
  
  // Cap at 100, min 0
  score = Math.max(0, Math.min(100, score));
  
  return { newHealthScore: score, statusMessage: score > 70 ? 'Healthy' : score > 40 ? 'Needs Attention' : 'Critical' };
}

async function updateCommunityNode(state: typeof CommunityHealthStateAnnotation.State) {
  if (adminDb && state.communityId) {
    try {
      await adminDb.collection('communities').doc(state.communityId).update({
        healthScore: state.newHealthScore,
      });
    } catch (e) {
      console.error("Update community health failed:", e);
    }
  }
  return {};
}

const builder = new StateGraph(CommunityHealthStateAnnotation)
  .addNode("gatherMetrics", gatherMetricsNode)
  .addNode("calculateHealth", calculateHealthNode)
  .addNode("updateCommunity", updateCommunityNode)
  
  .addEdge(START, "gatherMetrics")
  .addEdge("gatherMetrics", "calculateHealth")
  .addEdge("calculateHealth", "updateCommunity")
  .addEdge("updateCommunity", END);

const checkpointer = new MemorySaver();
export const communityHealthGraph = builder.compile({ checkpointer });
