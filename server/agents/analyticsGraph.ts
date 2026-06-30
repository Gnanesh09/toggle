import { StateGraph, START, END, Annotation, MemorySaver } from "@langchain/langgraph";
import { adminDb } from "../firebaseAdmin";

export const AnalyticsStateAnnotation = Annotation.Root({
  timestamp: Annotation<number>(),
  totalIssues: Annotation<number>(),
  resolvedIssues: Annotation<number>(),
  activeUsers: Annotation<number>(),
  topCategory: Annotation<string>(),
});

async function aggregateDataNode(state: typeof AnalyticsStateAnnotation.State) {
  let total = 0;
  let resolved = 0;
  const categoryCounts: Record<string, number> = {};
  
  if (adminDb) {
    try {
      const snapshot = await adminDb.collection('issues').get();
      total = snapshot.size;
      
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.status === 'Resolved') resolved++;
        
        const cat = data.category || 'Other';
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      });
    } catch (e) {
      console.error("Analytics aggregation failed:", e);
    }
  }
  
  let topCat = 'None';
  let maxCount = 0;
  for (const [cat, count] of Object.entries(categoryCounts)) {
    if (count > maxCount) {
      maxCount = count;
      topCat = cat;
    }
  }
  
  return { totalIssues: total, resolvedIssues: resolved, topCategory: topCat };
}

async function updateDashboardNode(state: typeof AnalyticsStateAnnotation.State) {
  if (adminDb) {
    try {
      // In a real app, you might have an 'analytics' collection for daily snapshots
      const today = new Date().toISOString().split('T')[0];
      await adminDb.collection('analytics').doc(today).set({
        timestamp: Date.now(),
        totalIssues: state.totalIssues,
        resolvedIssues: state.resolvedIssues,
        topCategory: state.topCategory,
      }, { merge: true });
    } catch (e) {
      console.error("Dashboard update failed:", e);
    }
  }
  return {};
}

const builder = new StateGraph(AnalyticsStateAnnotation)
  .addNode("aggregateData", aggregateDataNode)
  .addNode("updateDashboard", updateDashboardNode)
  
  .addEdge(START, "aggregateData")
  .addEdge("aggregateData", "updateDashboard")
  .addEdge("updateDashboard", END);

const checkpointer = new MemorySaver();
export const analyticsGraph = builder.compile({ checkpointer });
