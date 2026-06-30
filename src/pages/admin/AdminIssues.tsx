import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchIssues, updateIssue } from '../../lib/api';
import { 
  Bot, 
  MapPin, 
  Clock, 
  ShieldAlert, 
  MessageSquare, 
  Users, 
  ArrowRight,
  MoreVertical,
  Wand2,
  X,
  Building,
  ChevronLeft
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Issue } from '../../types';

export default function AdminIssues() {
  const queryClient = useQueryClient();
  const { data: issues = [], isLoading } = useQuery({
    queryKey: ['issues'],
    queryFn: fetchIssues,
    refetchInterval: 3000,
  });

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);

  const selectedIssue = issues.find(i => i.id === selectedIssueId);

  const updateIssueMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Issue> }) => updateIssue(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setShowAssignModal(false);
      setShowEscalateModal(false);
    },
  });

  const handleAssign = (department: string) => {
    if (selectedIssue) {
      updateIssueMutation.mutate({
        id: selectedIssue.id,
        data: { status: 'Department Assigned', assignedDepartment: department }
      });
    }
  };

  const handleEscalate = () => {
    if (selectedIssue) {
      updateIssueMutation.mutate({
        id: selectedIssue.id,
        data: { status: 'Escalated', severity: 10 }
      });
    }
  };

  const handleMarkResolved = () => {
    if (selectedIssue) {
      updateIssueMutation.mutate({
        id: selectedIssue.id,
        data: { status: 'Pending Community Verification', resolvedAt: Date.now() }
      });
    }
  };

  const departments = ['Road Maintenance', 'Water Supply', 'Electricity', 'Waste Management', 'Public Safety'];

  if (isLoading) {
    return <div className="p-4 text-white text-center text-sm mt-10">Loading workspace...</div>;
  }

  if (issues.length === 0) {
    return <div className="p-4 text-white text-center text-sm mt-10">No issues found.</div>;
  }

  return (
    <div className="relative min-h-full flex h-[100dvh] overflow-hidden">
      {/* Issues List */}
      <div className={`w-full md:w-80 lg:w-96 flex flex-col p-4 border-r border-white/5 bg-[#0A0A0B] overflow-y-auto ${selectedIssueId ? 'hidden md:flex' : 'flex'}`}>
        <div className="mb-4">
          <h2 className="font-bold text-white tracking-tight">Active Issues</h2>
          <p className="text-xs text-zinc-500">{issues.length} total reports</p>
        </div>
        
        <div className="space-y-3">
          {issues.map(issue => (
            <button
              key={issue.id}
              onClick={() => setSelectedIssueId(issue.id)}
              className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                selectedIssueId === issue.id 
                  ? 'bg-zinc-800 border-white/20' 
                  : 'bg-zinc-900/60 border-white/5 hover:border-white/10'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1 ${
                  issue.severity && issue.severity >= 8 ? 'bg-[#FF3366]/20 text-[#FF3366]' : 'bg-emerald-500/20 text-emerald-500'
                }`}>
                  {issue.severity && issue.severity >= 8 && <ShieldAlert size={10} />}
                  Sev {issue.severity || 5}
                </span>
                <span className="text-[10px] text-zinc-500">{formatDistanceToNow(issue.createdAt)}</span>
              </div>
              <h4 className="text-sm font-bold text-white truncate">{issue.title}</h4>
              <p className="text-xs text-zinc-400 mt-1 truncate">{issue.category}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Detail View */}
      {selectedIssue ? (
        <div className={`flex-1 flex flex-col bg-[#0A0A0B] h-full ${!selectedIssueId ? 'hidden md:flex' : 'flex'} absolute inset-0 md:static z-20 md:z-auto`}>
          <div className="sticky top-0 z-30 bg-black/80 backdrop-blur-md px-4 py-3 border-b border-zinc-900 flex items-center justify-between">
            <button onClick={() => setSelectedIssueId(null)} className="p-2 -ml-2 text-zinc-400 hover:text-white md:hidden">
              <ChevronLeft size={24} />
            </button>
            <h1 className="text-sm font-bold tracking-tight text-white truncate flex-1 text-center md:text-left">Issue Details</h1>
            <div className="w-8 md:hidden"></div> {/* Balancer */}
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
            <div className="max-w-3xl mx-auto space-y-6 w-full">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className={`text-xs font-bold px-2 py-1 rounded-md border ${
                  selectedIssue.status === 'Escalated' ? 'bg-[#FF3366]/20 border-[#FF3366]/30 text-[#FF3366]' :
                  selectedIssue.status === 'Department Assigned' ? 'bg-[#00BFFF]/20 border-[#00BFFF]/30 text-[#00BFFF]' :
                  'bg-zinc-800 border-white/10 text-white'
                }`}>
                  {selectedIssue.status || 'Reported'}
                </span>
                {selectedIssue.assignedDepartment && (
                  <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-zinc-800 border border-white/10 text-zinc-300 flex items-center gap-1">
                    <Building size={10} /> {selectedIssue.assignedDepartment}
                  </span>
                )}
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white mb-2">{selectedIssue.title}</h2>
              <p className="text-xs text-zinc-400 flex items-center gap-1.5 mb-4">
                <MapPin size={12} className="text-[#6C63FF]" />
                {selectedIssue.location.lat.toFixed(4)}, {selectedIssue.location.lng.toFixed(4)}
              </p>

              <div className="w-full aspect-video rounded-3xl overflow-hidden bg-zinc-900 border border-white/10 relative mb-4">
                {selectedIssue.imageUrl ? (
                  <img src={selectedIssue.imageUrl} alt={selectedIssue.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-zinc-700">
                    <ShieldAlert size={32} className="mb-2 opacity-50" />
                    <span className="text-xs font-bold uppercase tracking-widest">No Image</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={() => setShowAssignModal(true)}
                className="w-full bg-[#6C63FF] hover:bg-[#5A52D5] text-white font-bold py-3.5 rounded-2xl transition-colors text-sm disabled:opacity-50"
                disabled={updateIssueMutation.isPending || selectedIssue.status === 'Pending Community Verification' || selectedIssue.status === 'Closed'}
              >
                Assign Department
              </button>
              <button 
                onClick={handleMarkResolved}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 rounded-2xl transition-colors text-sm disabled:opacity-50"
                disabled={updateIssueMutation.isPending || selectedIssue.status === 'Pending Community Verification' || selectedIssue.status === 'Closed'}
              >
                Mark Resolved
              </button>
              <button 
                onClick={() => setShowEscalateModal(true)}
                className="w-full bg-zinc-900 border border-white/10 hover:border-[#FF3366]/50 text-[#FF3366] font-bold py-3.5 rounded-2xl transition-colors text-sm disabled:opacity-50"
                disabled={updateIssueMutation.isPending || selectedIssue.status === 'Escalated' || selectedIssue.status === 'Closed'}
              >
                Escalate Issue
              </button>
            </div>

            <div className="bg-zinc-900/40 border border-white/5 rounded-3xl p-5">
              <h3 className="font-bold text-white text-sm mb-3">Description</h3>
              <p className="text-zinc-300 text-xs leading-relaxed">{selectedIssue.description}</p>
            </div>

            {/* AI Coprocessor Panel */}
            <div className="bg-gradient-to-b from-[#6C63FF]/20 to-zinc-900/40 border border-[#6C63FF]/30 rounded-3xl p-5 relative overflow-hidden">
              <div className="flex items-center gap-2 mb-4 relative z-10">
                <div className="w-7 h-7 rounded-lg bg-[#6C63FF] flex items-center justify-center">
                  <Wand2 size={14} className="text-white" />
                </div>
                <h3 className="font-bold text-white tracking-tight text-sm">AI Assessment</h3>
              </div>

              <div className="space-y-2 relative z-10">
                <div className="bg-black/40 rounded-xl p-3 border border-white/5 flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Suggested Dept</span>
                  <span className="text-xs font-bold text-white">{selectedIssue.suggestedDepartment || 'Public Works'}</span>
                </div>
                <div className="bg-black/40 rounded-xl p-3 border border-white/5 flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Est. Cost</span>
                  <span className="text-xs font-bold text-[#FFFC00]">{selectedIssue.estimatedCost ? `$${selectedIssue.estimatedCost}` : '$450 - $800'}</span>
                </div>
                <div className="bg-black/40 rounded-xl p-3 border border-white/5 flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">Priority</span>
                  <span className="text-xs font-bold text-[#FF3366]">{selectedIssue.priority || selectedIssue.estimatedPriority || 'High'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center bg-[#0A0A0B]">
          <div className="text-center text-zinc-500">
            <Wand2 size={48} className="mx-auto mb-4 opacity-20" />
            <p className="font-bold uppercase tracking-widest text-xs">Select an issue to view details</p>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-zinc-900 border border-white/10 rounded-3xl w-full overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center p-5 border-b border-white/5">
              <h3 className="font-bold text-white">Assign Department</h3>
              <button onClick={() => setShowAssignModal(false)} className="text-zinc-500 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {departments.map(dept => (
                <button
                  key={dept}
                  onClick={() => handleAssign(dept)}
                  className="w-full flex items-center justify-between p-4 rounded-2xl bg-zinc-800/50 hover:bg-zinc-800 border border-transparent transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <Building size={16} className="text-[#6C63FF]" />
                    <span className="font-bold text-white text-sm">{dept}</span>
                  </div>
                  <ArrowRight size={14} className="text-zinc-500" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Escalate Modal */}
      {showEscalateModal && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-zinc-900 border border-white/10 rounded-3xl w-full overflow-hidden shadow-2xl">
            <div className="p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-[#FF3366]/20 flex items-center justify-center mx-auto mb-4 border border-[#FF3366]/30">
                <ShieldAlert size={24} className="text-[#FF3366]" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Escalate Issue?</h3>
              <p className="text-zinc-400 text-xs mb-6 px-4">
                Marking severity 10 will notify authorities and move to critical queue.
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowEscalateModal(false)}
                  className="flex-1 py-3.5 rounded-2xl bg-zinc-800 text-white font-bold text-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleEscalate}
                  className="flex-1 py-3.5 rounded-2xl bg-[#FF3366] text-white font-bold text-sm"
                >
                  {updateIssueMutation.isPending ? 'Working...' : 'Escalate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
