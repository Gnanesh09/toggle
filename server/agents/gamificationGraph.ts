import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const GamificationStateAnnotation = Annotation.Root({
  userId: Annotation<string>(),
  action: Annotation<string>(), // 'report_issue', 'verify_issue', 'resolve_issue'
  
  xpAwarded: Annotation<number>(),
  newRank: Annotation<string>(),
  badgesEarned: Annotation<string[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
});

async function calculateXPNode(state: typeof GamificationStateAnnotation.State) {
  let xp = 0;
  switch (state.action) {
    case 'report_issue': xp = 50; break;
    case 'verify_issue': xp = 20; break;
    case 'resolve_issue': xp = 150; break;
    default: xp = 10;
  }
  return { xpAwarded: xp };
}

async function updateRankNode(state: typeof GamificationStateAnnotation.State) {
  if (adminDb && state.userId) {
    try {
      const userRef = adminDb.collection('users').doc(state.userId);
      const userDoc = await userRef.get();
      
      if (userDoc.exists) {
        const userData = userDoc.data();
        const currentXP = userData?.contributionScore || 0;
        const newXP = currentXP + state.xpAwarded;
        
        let newRank = userData?.rank || 'Newcomer';
        if (newXP > 1000) newRank = 'Hero';
        else if (newXP > 500) newRank = 'Guardian';
        else if (newXP > 200) newRank = 'Scout';

        await userRef.update({
          contributionScore: newXP,
          rank: newRank,
          issuesReported: state.action === 'report_issue' ? (userData?.issuesReported || 0) + 1 : userData?.issuesReported,
          issuesVerified: state.action === 'verify_issue' ? (userData?.issuesVerified || 0) + 1 : userData?.issuesVerified,
        });
        
        return { newRank };
      }
    } catch (e) {
      console.error("Gamification rank update failed:", e);
    }
  }
  return { newRank: "Unknown" };
}

const builder = new StateGraph(GamificationStateAnnotation)
  .addNode("calculateXP", calculateXPNode)
  .addNode("updateRank", updateRankNode)
  
  .addEdge(START, "calculateXP")
  .addEdge("calculateXP", "updateRank")
  .addEdge("updateRank", END);

const checkpointer = new MemorySaver();
export const gamificationGraph = builder.compile({ checkpointer });
