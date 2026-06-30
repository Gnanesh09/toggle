import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const EscalationStateAnnotation = Annotation.Root({
  issueId: Annotation<string>(),
  currentEscalationLevel: Annotation<number>(),
  assignedOfficer: Annotation<string>(),
  
  newEscalationLevel: Annotation<number>(),
  newAssignedOfficer: Annotation<string>(),
  departmentHead: Annotation<string>(),
  status: Annotation<string>(),
});

async function determineEscalationNode(state: typeof EscalationStateAnnotation.State) {
  const currentLevel = state.currentEscalationLevel || 0;
  const newLevel = currentLevel + 1;
  let newOfficer = state.assignedOfficer;
  let deptHead = 'Unknown';
  
  if (adminDb && state.issueId) {
    try {
      const issueDoc = await adminDb.collection('issues').doc(state.issueId).get();
      if (issueDoc.exists) {
        const data = issueDoc.data();
        const dept = data?.suggestedDepartment || 'General Services';
        
        // Mocking department head lookup
        deptHead = `${dept} Head`;
        
        if (newLevel === 1) newOfficer = 'Senior Officer';
        else if (newLevel === 2) newOfficer = deptHead;
        else if (newLevel >= 3) newOfficer = 'Municipal Commissioner';
      }
    } catch (e) {
      console.error("Determine escalation failed:", e);
    }
  }
  
  return { newEscalationLevel: newLevel, newAssignedOfficer: newOfficer, departmentHead: deptHead };
}

async function updateIssueNode(state: typeof EscalationStateAnnotation.State) {
  if (adminDb && state.issueId) {
    try {
      await adminDb.collection('issues').doc(state.issueId).update({
        escalationLevel: state.newEscalationLevel,
        assignedOfficer: state.newAssignedOfficer,
        isEscalated: true,
        status: 'Escalated'
      });
      return { status: 'Escalation Updated' };
    } catch (e) {
      console.error("Escalation update failed:", e);
    }
  }
  return { status: 'Failed' };
}

async function notifyStakeholdersNode(state: typeof EscalationStateAnnotation.State) {
  // We could call the Notification Graph here
  console.log(`Escalation notification for ${state.issueId}: Assigned to ${state.newAssignedOfficer}`);
  return {};
}

const builder = new StateGraph(EscalationStateAnnotation)
  .addNode("determineEscalation", determineEscalationNode)
  .addNode("updateIssue", updateIssueNode)
  .addNode("notifyStakeholders", notifyStakeholdersNode)
  
  .addEdge(START, "determineEscalation")
  .addEdge("determineEscalation", "updateIssue")
  .addEdge("updateIssue", "notifyStakeholders")
  .addEdge("notifyStakeholders", END);

const checkpointer = new MemorySaver();
export const escalationGraph = builder.compile({ checkpointer });
