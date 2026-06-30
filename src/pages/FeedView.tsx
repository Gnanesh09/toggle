import React, { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { fetchIssues, likeIssue, verifyIssue, fetchUser } from '../lib/api';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Search, MapPin, Heart, Flame, ShieldAlert, CheckCircle2, 
  SlidersHorizontal, ArrowRight, Zap, Layers, BadgeCheck, MessageCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router';

import { useAppStore } from '../store';

export default function FeedView() {
  const queryClient = useQueryClient();
  const globalUser = useAppStore(state => state.user);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'trending' | 'severity' | 'resolved'>('all');

  const { data: userProfile } = useQuery({
    queryKey: ['userProfile', globalUser?.id],
    queryFn: () => fetchUser(globalUser!.id),
    enabled: !!globalUser?.id,
  });

  const user = userProfile || globalUser;

  const { data: issues = [], isLoading } = useQuery({
    queryKey: ['issues'],
    queryFn: fetchIssues,
  });

  const likeMutation = useMutation({
    mutationFn: (issue: any) => likeIssue(issue.id, issue, user!.id),
    onMutate: async (targetIssue) => {
      await queryClient.cancelQueries({ queryKey: ['issues'] });
      const previousIssues = queryClient.getQueryData(['issues']);
      queryClient.setQueryData(['issues'], (old: any[]) => {
        return old.map(issue => {
          if (issue.id === targetIssue.id) {
            const likedBy = issue.likedBy || [];
            const isLiked = likedBy.includes(user!.id);
            return {
              ...issue,
              likes: isLiked ? (issue.likes || 1) - 1 : (issue.likes || 0) + 1,
              likedBy: isLiked ? likedBy.filter((id: string) => id !== user!.id) : [...likedBy, user!.id]
            };
          }
          return issue;
        });
      });
      return { previousIssues };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['issues'], context?.previousIssues);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (issue: any) => verifyIssue(issue.id, issue, user!.id),
    onMutate: async (targetIssue) => {
      await queryClient.cancelQueries({ queryKey: ['issues'] });
      const previousIssues = queryClient.getQueryData(['issues']);
      queryClient.setQueryData(['issues'], (old: any[]) => {
        return old.map(issue => {
          if (issue.id === targetIssue.id) {
            const verifiedBy = issue.verifiedBy || [];
            const isVerified = verifiedBy.includes(user!.id);
            return {
              ...issue,
              verificationCount: isVerified ? (issue.verificationCount || 1) - 1 : (issue.verificationCount || 0) + 1,
              verifiedBy: isVerified ? verifiedBy.filter((id: string) => id !== user!.id) : [...verifiedBy, user!.id]
            };
          }
          return issue;
        });
      });
      return { previousIssues };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['issues'], context?.previousIssues);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  // Handle local optimistic liking
  const handleLike = (e: React.MouseEvent, issue: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    likeMutation.mutate(issue);
  };

  // Handle local optimistic verification
  const handleVerify = (e: React.MouseEvent, issue: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    verifyMutation.mutate(issue);
  };

  // Filter & Search Logic
  let filteredIssues = issues.filter(issue => {
    const queryStr = searchQuery.toLowerCase().trim();
    if (!queryStr) return true;
    
    const title = (issue.title || '').toLowerCase();
    const description = (issue.description || '').toLowerCase();
    const category = (issue.category || '').toLowerCase();
    const status = (issue.status || '').toLowerCase();
    const dept = (issue.suggestedDepartment || '').toLowerCase();
    
    return (
      title.includes(queryStr) ||
      description.includes(queryStr) ||
      category.includes(queryStr) ||
      status.includes(queryStr) ||
      dept.includes(queryStr)
    );
  });

  if (activeFilter === 'trending') {
    filteredIssues = [...filteredIssues].sort((a, b) => {
      const scoreA = (a.likes || 0) + (a.verificationCount || 0);
      const scoreB = (b.likes || 0) + (b.verificationCount || 0);
      return scoreB - scoreA;
    });
  } else if (activeFilter === 'severity') {
    filteredIssues = [...filteredIssues].sort((a, b) => (b.severity || 0) - (a.severity || 0));
  } else if (activeFilter === 'resolved') {
    filteredIssues = filteredIssues.filter(issue => issue.status === 'Resolved' || issue.status === 'Closed');
  }

  // Background gradient lookup
  const getGradientForCategory = (category: string) => {
    switch (category) {
      case 'Road Damage': return 'from-[#FF3366] to-[#FF9933]';
      case 'Water Leakage': return 'from-[#00BFFF] to-[#0055FF]';
      case 'Garbage': return 'from-[#9D4EDD] to-[#FF007F]';
      case 'Streetlight': return 'from-[#FFFC00] to-[#FF9900]';
      default: return 'from-[#FF3366] to-[#9D4EDD]';
    }
  };

  return (
    <div className="flex flex-col bg-[#0A0A0B] font-sans text-white">
      
      {/* 1. Header Area with User Avatar & Local Points */}
      <div className="px-5 pt-6 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="w-12 h-12 ring-2 ring-[#FF3366]/40 p-0.5">
              <AvatarImage src={`https://i.pravatar.cc/150?u=${user?.id || 'current_user'}`} className="rounded-full" />
              <AvatarFallback className="bg-zinc-800 text-white font-bold">{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-[#0A0A0B]"></span>
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[#FF3366]">{user?.rank || 'Active Citizen'}</span>
            <h2 className="text-base font-semibold text-white tracking-tight leading-none mt-0.5">{user?.displayName || 'Citizen'}</h2>
          </div>
        </div>

        {/* Dynamic points counter */}
        <div className="flex items-center gap-1.5 bg-zinc-900/60 border border-zinc-800/80 px-3.5 py-1.5 rounded-full shadow-inner">
          <Zap size={14} className="text-[#FFFC00] fill-current animate-pulse" />
          <span className="text-xs font-semibold tracking-tight text-[#FFFC00]">{user?.contributionScore || 0} PTS</span>
        </div>
      </div>

      {/* 2. Premium Curved Search Bar */}
      <div className="px-5 mb-5">
        <div className="relative flex items-center">
          <Search size={18} className="absolute left-4 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Search all civic reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-12 pl-12 pr-12 bg-zinc-900/40 border border-zinc-800/80 rounded-2xl text-sm text-zinc-200 placeholder:text-zinc-500 outline-none focus:border-[#FF3366]/60 focus:ring-1 focus:ring-[#FF3366]/60 transition-all"
          />
          <button className="absolute right-4 text-zinc-500 hover:text-white transition-colors">
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* 3. Horizontal Toggle Filters (Inspired by NFT collections) */}
      <div className="px-5 mb-6">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button 
            onClick={() => setActiveFilter('all')}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold tracking-wide border transition-all whitespace-nowrap active:scale-95 ${activeFilter === 'all' ? 'bg-white text-black border-white shadow-lg shadow-white/5' : 'bg-zinc-900/40 text-zinc-400 border-zinc-800/80 hover:text-white'}`}
          >
            <Layers size={13} />
            All Reports
          </button>
          
          <button 
            onClick={() => setActiveFilter('trending')}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold tracking-wide border transition-all whitespace-nowrap active:scale-95 ${activeFilter === 'trending' ? 'bg-[#FF3366] text-white border-[#FF3366] shadow-lg' : 'bg-zinc-900/40 text-zinc-400 border-zinc-800/80 hover:text-white'}`}
          >
            <Flame size={13} className={activeFilter === 'trending' ? 'text-white' : 'text-[#FF3366]'} />
            Trending 🔥
          </button>

          <button 
            onClick={() => setActiveFilter('severity')}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold tracking-wide border transition-all whitespace-nowrap active:scale-95 ${activeFilter === 'severity' ? 'bg-[#FF9933] text-white border-[#FF9933] shadow-lg' : 'bg-zinc-900/40 text-zinc-400 border-zinc-800/80 hover:text-white'}`}
          >
            <ShieldAlert size={13} className={activeFilter === 'severity' ? 'text-white' : 'text-[#FF9933]'} />
            High Severity ⚠️
          </button>

          <button 
            onClick={() => setActiveFilter('resolved')}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold tracking-wide border transition-all whitespace-nowrap active:scale-95 ${activeFilter === 'resolved' ? 'bg-emerald-500 text-white border-emerald-500 shadow-lg' : 'bg-zinc-900/40 text-zinc-400 border-zinc-800/80 hover:text-white'}`}
          >
            <CheckCircle2 size={13} className={activeFilter === 'resolved' ? 'text-white' : 'text-emerald-500'} />
            Recently Solved ✅
          </button>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="flex-1 flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-zinc-900 border-t-[#FF3366] rounded-full animate-spin mb-3" />
          <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Scanning local reports...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && filteredIssues.length === 0 && (
        <div className="px-5 py-12 text-center bg-zinc-900/20 border border-zinc-900 rounded-3xl mx-5">
          <Layers className="mx-auto text-zinc-600 mb-3" size={32} />
          <h3 className="text-white font-bold text-base">No Matching Reports</h3>
          <p className="text-zinc-500 text-xs mt-1 max-w-[240px] mx-auto">Try adjusting your filters or typing another query.</p>
        </div>
      )}

      {/* 4. Display ALL Reported Issues as beautiful, high-fidelity premium cards */}
      {!isLoading && filteredIssues.length > 0 && (
        <div className="px-5 space-y-6">
          <div className="flex justify-between items-center px-1">
            <span className="text-sm font-semibold text-zinc-400">All local reports</span>
            <span className="text-xs text-zinc-500 font-semibold">{filteredIssues.length} active cases</span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {filteredIssues.map((issue) => (
              <Link 
                key={issue.id} 
                to={`/issue/${issue.id}`} 
                className="block group relative aspect-[4/5] w-full rounded-[2.2rem] overflow-hidden border border-zinc-800/80 shadow-2xl transition-all duration-300 hover:scale-[0.99] hover:border-zinc-700/80"
              >
                {/* Image background or custom styled category gradient */}
                {issue.imageUrl ? (
                  <img 
                    src={issue.imageUrl} 
                    alt={issue.title} 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                  />
                ) : (
                  <div className={`absolute inset-0 bg-gradient-to-br ${getGradientForCategory(issue.category)} flex flex-col justify-center p-8`}>
                    <div className="w-16 h-16 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mb-4">
                      <ShieldAlert size={32} className="text-white" />
                    </div>
                    <h2 className="text-3xl font-semibold tracking-tight text-white leading-tight drop-shadow-xl">{issue.title}</h2>
                  </div>
                )}

                {/* Gradient Overlay for legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/40 pointer-events-none" />

                {/* Status Badge */}
                <div className="absolute top-5 left-5 z-10">
                  <span className={`px-3 py-1.5 rounded-full text-[11px] font-semibold shadow-md border border-white/5 backdrop-blur-md ${
                    issue.status === 'Resolved' || issue.status === 'Closed'
                      ? 'bg-emerald-500/80 text-white'
                      : issue.status === 'In Progress'
                      ? 'bg-blue-500/80 text-white'
                      : 'bg-[#FF3366]/80 text-white'
                  }`}>
                    ● {issue.status}
                  </span>
                </div>

                {/* Interactive Action Side Controls */}
                <div className="absolute top-5 right-3 flex flex-col items-center gap-3.5 z-10 w-16">
                  {/* Like Control */}
                  <div className="flex flex-col items-center w-full">
                    <button 
                      onClick={(e) => handleLike(e, issue)}
                      className={`w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center shadow-lg active:scale-90 transition-all ${
                        user && issue.likedBy?.includes(user.id)
                          ? 'bg-[#FF3366] border-[#FF3366] text-white' 
                          : 'bg-black/40 border-white/10 text-white hover:bg-black/60'
                      }`}
                    >
                      <Heart size={18} className={user && issue.likedBy?.includes(user.id) ? 'fill-current' : ''} />
                    </button>
                    <span className="text-[9px] font-bold tracking-tight text-white/90 bg-black/50 px-2 py-0.5 rounded-full mt-1.5 whitespace-nowrap shadow-sm border border-white/5 text-center">
                      {issue.likes || 0} Likes
                    </span>
                  </div>

                  {/* Verify Control - shifted below like button, fully rounded like it */}
                  <div className="flex flex-col items-center w-full">
                    <button 
                      onClick={(e) => handleVerify(e, issue)}
                      className={`w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center shadow-lg active:scale-90 transition-all ${
                        user && issue.verifiedBy?.includes(user.id)
                          ? 'bg-emerald-500 border-emerald-500 text-white' 
                          : 'bg-black/40 border-white/10 text-zinc-200 hover:bg-black/60 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 size={18} className={user && issue.verifiedBy?.includes(user.id) ? 'fill-current' : ''} />
                    </button>
                    <span className="text-[9px] font-bold tracking-tight text-white/90 bg-black/50 px-2 py-0.5 rounded-full mt-1.5 whitespace-nowrap shadow-sm border border-white/5 text-center">
                      {issue.verificationCount || 0} Verify
                    </span>
                  </div>
                </div>

                {/* Bottom Floating Glassmorphism Detail Panel */}
                <div className="absolute bottom-5 inset-x-5 z-10">
                  <div className="bg-black/45 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex items-center justify-between shadow-xl">
                    <div className="flex-1 min-w-0 pr-2">
                      <h3 className="text-white font-bold text-lg leading-tight truncate drop-shadow-md">{issue.title}</h3>
                      <p className="text-zinc-300 text-xs truncate mt-0.5">{issue.description}</p>
                      
                      <div className="flex items-center gap-2 mt-2">
                        <Avatar className="w-5 h-5">
                          <AvatarImage src={`https://i.pravatar.cc/150?u=${issue.authorId}`} />
                          <AvatarFallback className="text-[9px] bg-zinc-800 text-zinc-300">U</AvatarFallback>
                        </Avatar>
                        <span className="text-[10px] text-zinc-400 font-bold">{issue.authorId || 'anonymous'}</span>
                        <span className="text-[10px] text-zinc-500">•</span>
                        <span className="text-[10px] text-zinc-500 font-bold">{formatDistanceToNow(issue.createdAt, { addSuffix: true })}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-[11px] font-extrabold bg-white text-black px-4 py-2.5 rounded-xl flex items-center gap-1 hover:bg-zinc-150 transition-all shadow-lg active:scale-95">
                        Inspect
                        <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                </div>

              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
