import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchIssues } from '../../lib/api';
import { BrainCircuit, Activity, Bot, Zap, Clock, CheckCircle2, Server, Database, Terminal } from 'lucide-react';
import { Issue } from '../../types';

export default function AdminAIEngine() {
  const { data: issues = [] } = useQuery({
    queryKey: ['issues'],
    queryFn: fetchIssues,
    refetchInterval: 3000,
  });

  // Filter issues that have an audit trail (processed by AI)
  const aiProcessedIssues = issues.filter(i => i.auditTrail && i.auditTrail.length > 0)
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="flex flex-col h-full bg-[#0A0A0B] overflow-y-auto p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white mb-1 flex items-center gap-2">
            <BrainCircuit className="text-[#6C63FF]" />
            AI Engine Monitor
          </h2>
          <p className="text-zinc-400 text-sm">Live visualization of LangGraph multi-agent orchestration.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest">System Online</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-900/60 border border-white/5 p-5 rounded-3xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-[#6C63FF]/20 rounded-xl text-[#6C63FF]">
              <Bot size={20} />
            </div>
            <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wider">Active Agents</h3>
          </div>
          <p className="text-3xl font-bold text-white">8</p>
        </div>
        
        <div className="bg-zinc-900/60 border border-white/5 p-5 rounded-3xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-500/20 rounded-xl text-emerald-500">
              <Activity size={20} />
            </div>
            <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wider">Processed Issues</h3>
          </div>
          <p className="text-3xl font-bold text-white">{aiProcessedIssues.length}</p>
        </div>

        <div className="bg-zinc-900/60 border border-white/5 p-5 rounded-3xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-[#FFFC00]/20 rounded-xl text-[#FFFC00]">
              <Zap size={20} />
            </div>
            <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wider">Avg Latency</h3>
          </div>
          <p className="text-3xl font-bold text-white">1.2s</p>
        </div>

        <div className="bg-zinc-900/60 border border-white/5 p-5 rounded-3xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-[#FF3366]/20 rounded-xl text-[#FF3366]">
              <Terminal size={20} />
            </div>
            <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wider">Nodes Executed</h3>
          </div>
          <p className="text-3xl font-bold text-white">{aiProcessedIssues.reduce((acc, curr) => acc + (curr.auditTrail?.length || 0), 0)}</p>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-lg font-bold text-white mb-4">Live Orchestration Logs</h3>
        <div className="bg-zinc-900/40 border border-white/5 rounded-3xl p-1 overflow-hidden">
          {aiProcessedIssues.length === 0 ? (
            <div className="p-12 text-center text-zinc-500">
              <Server size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-bold uppercase tracking-widest text-xs">Waiting for events...</p>
            </div>
          ) : (
            <div className="space-y-1">
              {aiProcessedIssues.slice(0, 10).map((issue) => (
                <div key={issue.id} className="bg-black/40 p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div>
                      <h4 className="font-bold text-white text-sm mb-1">{issue.title}</h4>
                      <div className="flex items-center gap-3 text-xs text-zinc-500">
                        <span className="flex items-center gap-1"><Database size={12} /> ID: {issue.id.slice(0, 8)}...</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> {new Date(issue.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                       {issue.suggestedDepartment && (
                         <span className="px-2 py-1 bg-zinc-800 text-white rounded text-[10px] font-bold">Routing: {issue.suggestedDepartment}</span>
                       )}
                       {issue.estimatedCost && (
                         <span className="px-2 py-1 bg-zinc-800 text-[#FFFC00] rounded text-[10px] font-bold">Cost: ${issue.estimatedCost}</span>
                       )}
                       {issue.priority && (
                         <span className="px-2 py-1 bg-zinc-800 text-[#FF3366] rounded text-[10px] font-bold">Priority: {issue.priority}</span>
                       )}
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute left-[11px] top-4 bottom-4 w-px bg-white/10 z-0"></div>
                    <div className="space-y-3 relative z-10">
                      {issue.auditTrail?.map((log, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-[#6C63FF]/20 border border-[#6C63FF]/50 flex items-center justify-center shrink-0">
                            <CheckCircle2 size={12} className="text-[#6C63FF]" />
                          </div>
                          <span className="text-xs font-mono text-zinc-300 bg-zinc-900/80 px-3 py-1.5 rounded-lg border border-white/5 shadow-sm">
                            [Agent_Node] {log}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
