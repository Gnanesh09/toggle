import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const SLAStateAnnotation = Annotation.Root({
  timestamp: Annotation<number>(),
  breachedIssueIds: Annotation<string[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
});

async function checkSLANode(state: typeof SLAStateAnnotation.State) {
  const breached: string[] = [];
  if (adminDb) {
    try {
      const now = Date.now();
      const issuesRef = adminDb.collection('issues');
      // Simple SLA check: Active issues where slaDeadline is past
      const snapshot = await issuesRef
        .where('status', 'in', ['Active', 'Reported'])
        .where('slaDeadline', '<', now)
        .get();

      snapshot.forEach(doc => {
        breached.push(doc.id);
      });
    } catch (e) {
      console.error("SLA Check failed:", e);
    }
  }
  return { breachedIssueIds: breached };
}

async function triggerEscalationNode(state: typeof SLAStateAnnotation.State) {
  // In a real system, this would trigger the Escalation Graph for each breached issue
  console.log(`Triggering escalation for ${state.breachedIssueIds.length} issues.`);
  if (adminDb && state.breachedIssueIds.length > 0) {
    const batch = adminDb.batch();
    state.breachedIssueIds.forEach(id => {
      const ref = adminDb.collection('issues').doc(id);
      batch.update(ref, { isEscalated: true, status: 'Escalated' });
    });
    await batch.commit();
  }
  return {};
}

const builder = new StateGraph(SLAStateAnnotation)
  .addNode("checkSLA", checkSLANode)
  .addNode("triggerEscalation", triggerEscalationNode)
  
  .addEdge(START, "checkSLA")
  .addEdge("checkSLA", "triggerEscalation")
  .addEdge("triggerEscalation", END);

const checkpointer = new MemorySaver();
export const slaMonitoringGraph = builder.compile({ checkpointer });
