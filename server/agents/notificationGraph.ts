import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const NotificationStateAnnotation = Annotation.Root({
  userId: Annotation<string>(),
  title: Annotation<string>(),
  message: Annotation<string>(),
  type: Annotation<string>(),
  targetId: Annotation<string>(),
  status: Annotation<string>(),
});

async function constructMessageNode(state: typeof NotificationStateAnnotation.State) {
  // We can customize the message based on type
  const finalMessage = `[${state.type}] ${state.message}`;
  return { message: finalMessage };
}

async function dispatchNotificationNode(state: typeof NotificationStateAnnotation.State) {
  if (adminDb && state.userId) {
    try {
      await adminDb.collection('notifications').add({
        userId: state.userId,
        title: state.title,
        message: state.message,
        type: state.type,
        targetId: state.targetId,
        createdAt: Date.now(),
        read: false
      });
      return { status: "Delivered" };
    } catch (e) {
      console.error("Notification dispatch failed:", e);
      return { status: "Failed" };
    }
  }
  return { status: "Skipped" };
}

const builder = new StateGraph(NotificationStateAnnotation)
  .addNode("constructMessage", constructMessageNode)
  .addNode("dispatchNotification", dispatchNotificationNode)
  
  .addEdge(START, "constructMessage")
  .addEdge("constructMessage", "dispatchNotification")
  .addEdge("dispatchNotification", END);

const checkpointer = new MemorySaver();
export const notificationGraph = builder.compile({ checkpointer });
