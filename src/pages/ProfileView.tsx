import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAppStore } from '../store';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FileText, Bookmark, LogOut, ShieldAlert, CheckCircle2, Flame, Heart } from 'lucide-react';
import { fetchUser, fetchUserIssues, fetchUserVerifiedIssues } from '../lib/api';
import { useNavigate, Link } from 'react-router';
import { formatDistanceToNow } from 'date-fns';

export default function ProfileView() {
  const { user, setUser } = useAppStore();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'reported' | 'verified'>('reported');

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.id],
    queryFn: () => fetchUser(user!.id),
    enabled: !!user?.id,
  });

  const { data: reportedIssues = [], isLoading: isLoadingReports } = useQuery({
    queryKey: ['userReportedIssues', user?.id],
    queryFn: () => fetchUserIssues(user!.id),
    enabled: !!user?.id,
  });

  const { data: verifiedIssues = [], isLoading: isLoadingVerified } = useQuery({
    queryKey: ['userVerifiedIssues', user?.id],
    queryFn: () => fetchUserVerifiedIssues(user!.id),
    enabled: !!user?.id,
  });

  if (!user) return <div className="p-4 text-center">Not logged in</div>;

  const displayUser = profile || user;

  const handleLogout = () => {
    setUser(null);
    navigate('/');
  };

  const renderIssueList = (issues: any[]) => {
    if (issues.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 px-5 text-center">
          <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center mb-4">
            <FileText size={24} className="text-zinc-600" />
          </div>
          <p className="text-zinc-500 font-medium text-sm">No issues found</p>
        </div>
      );
    }

    return (
      <div className="px-5 py-4 space-y-4">
        {issues.map(issue => (
          <Link key={issue.id} to={`/issue/${issue.id}`} className="block">
            <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-2xl p-4 transition-all hover:bg-zinc-800/60 active:scale-[0.98]">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-md text-[10px] font-semibold tracking-wider uppercase ${
                    issue.status === 'Resolved' || issue.status === 'Closed'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : issue.status === 'In Progress'
                        ? 'bg-blue-500/10 text-blue-500'
                        : 'bg-zinc-500/10 text-zinc-400'
                  }`}>
                    {issue.status}
                  </span>
                  <span className="text-xs text-zinc-500 font-medium">
                    {formatDistanceToNow(issue.createdAt, { addSuffix: true })}
                  </span>
                </div>
              </div>
              <h3 className="font-semibold text-white mb-2 line-clamp-1">{issue.title}</h3>
              <p className="text-sm text-zinc-400 line-clamp-2 mb-3 leading-relaxed">{issue.description}</p>
              
              <div className="flex items-center gap-4 text-xs font-medium text-zinc-500">
                <div className="flex items-center gap-1.5">
                  <Heart size={14} className={issue.likes > 0 ? "text-red-500" : ""} />
                  <span className={issue.likes > 0 ? "text-red-500" : ""}>{issue.likes}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} className={issue.verificationCount > 0 ? "text-emerald-500" : ""} />
                  <span className={issue.verificationCount > 0 ? "text-emerald-500" : ""}>{issue.verificationCount}</span>
                </div>
                <div className="flex items-center gap-1.5 ml-auto">
                  <Flame size={14} className="text-[#FF9933]" />
                  <span className="text-[#FF9933]">Sev {issue.severity}/10</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col bg-[#0A0A0B] pb-6 text-white">
      {/* Top Header */}
      <div className="sticky top-0 z-10 bg-[#0A0A0B]/80 backdrop-blur-md px-5 py-4 border-b border-white/5 flex justify-between items-center">
        <h1 className="text-xl font-semibold tracking-tight text-white">{displayUser.displayName.replace(/\s+/g, '_').toLowerCase()}</h1>
        <button onClick={handleLogout} className="w-10 h-10 flex items-center justify-center rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors">
          <LogOut size={18} />
        </button>
      </div>

      <div className="px-5 pt-8 pb-4">
        {/* Profile Info Row */}
        <div className="flex items-center justify-between mb-8">
          <Avatar className="w-24 h-24 ring-2 ring-[#0055FF]/40 p-0.5">
            <AvatarImage src={`https://i.pravatar.cc/150?u=${displayUser.id}`} className="rounded-full" />
            <AvatarFallback className="bg-zinc-800 text-white font-bold text-2xl">{displayUser.displayName.charAt(0)}</AvatarFallback>
          </Avatar>

          <div className="flex flex-1 justify-evenly items-center ml-4">
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-white">{displayUser.issuesReported || 0}</span>
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Reports</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-white">{displayUser.issuesVerified || 0}</span>
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Verified</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-[#FFFC00]">{displayUser.contributionScore || 0}</span>
              <span className="text-[11px] font-medium text-[#FFFC00] uppercase tracking-wider">Score</span>
            </div>
          </div>
        </div>

        {/* Bio */}
        <div className="mb-6 space-y-1.5">
          <h2 className="text-lg font-bold text-white">{displayUser.displayName}</h2>
          <div className="flex items-center gap-2 text-sm">
            <ShieldAlert size={14} className="text-[#0055FF]" />
            <span className="text-zinc-300 font-medium">{displayUser.rank || 'Newcomer'}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-900 mt-2 mb-1 px-5 gap-6">
        <button 
          onClick={() => setActiveTab('reported')}
          className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'reported' 
              ? 'border-white text-white' 
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <FileText size={18} />
          <span className="text-sm font-semibold">Reported</span>
        </button>
        <button 
          onClick={() => setActiveTab('verified')}
          className={`py-3 flex items-center gap-2 border-b-2 transition-colors ${
            activeTab === 'verified' 
              ? 'border-white text-white' 
              : 'border-transparent text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <CheckCircle2 size={18} />
          <span className="text-sm font-semibold">Verified</span>
        </button>
      </div>

      {/* List */}
      <div className="min-h-[300px]">
        {activeTab === 'reported' && (isLoadingReports ? (
          <div className="p-8 text-center text-zinc-500 text-sm">Loading reports...</div>
        ) : (
          renderIssueList(reportedIssues)
        ))}
        {activeTab === 'verified' && (isLoadingVerified ? (
          <div className="p-8 text-center text-zinc-500 text-sm">Loading verifications...</div>
        ) : (
          renderIssueList(verifiedIssues)
        ))}
      </div>
    </div>
  );
}
