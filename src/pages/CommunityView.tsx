import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, Users, AlertTriangle, CheckCircle, TrendingUp, Shield, Award, Map as MapIcon, Share2, Activity } from 'lucide-react';
import { motion } from 'motion/react';
import { fetchCommunity, fetchCommunityLeaderboard, joinCommunity } from '../lib/community';
import { useAppStore } from '../store';

export default function CommunityView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const globalUser = useAppStore(state => state.user);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'leaderboard' | 'issues'>('overview');

  const { data: community, isLoading } = useQuery({
    queryKey: ['community', id],
    queryFn: () => fetchCommunity(id!),
    enabled: !!id,
  });

  const { data: leaderboard = [] } = useQuery({
    queryKey: ['communityLeaderboard', id],
    queryFn: () => fetchCommunityLeaderboard(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex-1 bg-[#0A0A0B] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!community) {
    return (
      <div className="flex-1 bg-[#0A0A0B] text-white flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle size={48} className="text-zinc-500 mb-4" />
        <h2 className="text-xl font-bold mb-2">Community Not Found</h2>
        <p className="text-zinc-400 mb-6">This community area doesn't exist yet.</p>
        <button onClick={() => navigate(-1)} className="px-6 py-3 bg-zinc-800 rounded-xl font-semibold">Go Back</button>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-[#0A0A0B] text-white overflow-y-auto pb-[80px]">
      {/* Header Banner */}
      <div className="relative h-64 bg-zinc-900 border-b border-zinc-800">
        <div className="absolute inset-0 opacity-20 bg-[url('https://images.unsplash.com/photo-1517737227091-6289b4f2c8d2?w=800&q=80')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] to-transparent" />
        
        <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between z-10">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/10"
          >
            <ChevronLeft size={24} />
          </button>
          <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/10">
            <Share2 size={20} />
          </button>
        </div>

        <div className="absolute bottom-0 inset-x-0 p-5 z-10">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-wider border border-blue-500/20">
                  {community.city}
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight mb-1">{community.name}</h1>
              <p className="text-sm text-zinc-400 font-medium">{community.suburb}, {community.state}</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-black text-emerald-400">{community.healthScore}</div>
              <div className="text-[10px] font-bold text-emerald-500/80 uppercase tracking-wider">Health Score</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex px-5 py-4 border-b border-zinc-900 overflow-x-auto hide-scrollbar">
        {['overview', 'leaderboard', 'issues'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-5 py-2 rounded-full text-sm font-semibold capitalize whitespace-nowrap transition-colors mr-2 ${
              activeTab === tab ? 'bg-white text-black' : 'bg-zinc-900 text-zinc-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="p-5">
        {activeTab === 'overview' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-4">
                <Users size={20} className="text-blue-500 mb-2" />
                <div className="text-2xl font-bold">{community.totalMembers}</div>
                <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Active Members</div>
              </div>
              <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-4">
                <AlertTriangle size={20} className="text-orange-500 mb-2" />
                <div className="text-2xl font-bold">{community.totalReports}</div>
                <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Total Reports</div>
              </div>
              <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-4">
                <CheckCircle size={20} className="text-emerald-500 mb-2" />
                <div className="text-2xl font-bold">{community.resolvedReports}</div>
                <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Issues Resolved</div>
              </div>
              <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-2xl p-4">
                <Activity size={20} className="text-purple-500 mb-2" />
                <div className="text-2xl font-bold">
                  {community.totalReports > 0 ? Math.round((community.resolvedReports / community.totalReports) * 100) : 0}%
                </div>
                <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Resolution Rate</div>
              </div>
            </div>

            {/* AI Insights placeholder */}
            <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Shield size={18} className="text-indigo-400" />
                <h3 className="font-semibold text-indigo-100">AI Community Insight</h3>
              </div>
              <p className="text-sm text-indigo-200/80 leading-relaxed">
                {community.name} has shown a strong response to road damage this month. Verification speed is 15% faster than city average. Keep up the momentum!
              </p>
            </div>

          </motion.div>
        )}

        {activeTab === 'leaderboard' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <h3 className="text-lg font-bold">Top Contributors</h3>
            
            {leaderboard.length === 0 ? (
              <div className="text-center py-10 text-zinc-500 text-sm">
                No contributors yet. Be the first!
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((member, index) => (
                  <div key={member.id} className="flex items-center gap-4 bg-zinc-900/50 border border-zinc-800/50 p-4 rounded-2xl">
                    <div className="text-lg font-black text-zinc-500 w-6 text-center">
                      {index + 1}
                    </div>
                    {member.userProfile?.photoURL ? (
                      <img src={member.userProfile.photoURL} className="w-10 h-10 rounded-full" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center font-bold">
                        {member.userProfile?.displayName?.charAt(0) || '?'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{member.userProfile?.displayName || 'Unknown Citizen'}</div>
                      <div className="text-xs text-zinc-400">
                        {member.issuesReported} reported • {member.issuesVerified} verified
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-emerald-400">{member.xp}</div>
                      <div className="text-[10px] text-zinc-500 uppercase">XP</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'issues' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
             <div className="text-center py-10 text-zinc-500 text-sm">
                View issues in this area via the Map or Feed.
             </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
