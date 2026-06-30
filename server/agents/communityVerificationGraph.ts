import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const VerificationStateAnnotation = Annotation.Root({
  issueId: Annotation<string>(),
  newVote: Annotation<number>(), // 1 for verify, -1 for reject
  voterId: Annotation<string>(),
  
  currentVerificationScore: Annotation<number>(),
  trustScoreAdjustments: Annotation<Record<string, number>>(),
  status: Annotation<string>(),
});

async function processVoteNode(state: typeof VerificationStateAnnotation.State) {
  // Logic to process the vote and update verification score
  return {
    currentVerificationScore: (state.currentVerificationScore || 0) + state.newVote,
  };
}

async function evaluateStatusNode(state: typeof VerificationStateAnnotation.State) {
  let newStatus = state.status;
  if (state.currentVerificationScore >= 5) {
    newStatus = 'Verified';
  } else if (state.currentVerificationScore <= -5) {
    newStatus = 'Rejected';
  }
  return { status: newStatus };
}

async function updateDbNode(state: typeof VerificationStateAnnotation.State) {
  if (adminDb && state.issueId) {
    await adminDb.collection('issues').doc(state.issueId).update({
      verificationScore: state.currentVerificationScore,
      status: state.status,
    });
  }
  return {};
}

const builder = new StateGraph(VerificationStateAnnotation)
  .addNode("processVote", processVoteNode)
  .addNode("evaluateStatus", evaluateStatusNode)
  .addNode("updateDb", updateDbNode)
  
  .addEdge(START, "processVote")
  .addEdge("processVote", "evaluateStatus")
  .addEdge("evaluateStatus", "updateDb")
  .addEdge("updateDb", END);

const checkpointer = new MemorySaver();
export const communityVerificationGraph = builder.compile({ checkpointer });
