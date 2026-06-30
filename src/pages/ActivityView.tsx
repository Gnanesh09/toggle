import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import { 
  Flame, ShieldCheck, Map, CheckCircle, 
  TrendingUp, Zap, Target as Goal, Star
} from 'lucide-react';
import { useAppStore } from '../store';
import { fetchUser, fetchUserIssues, fetchUserVerifiedIssues } from '../lib/api';
import { fetchUserCommunities, fetchTrendingCommunities, fetchNearbyCommunities } from '../lib/community';
import { useNavigate } from 'react-router';
import { useRealtimeLocation } from '../lib/useRealtimeLocation';

function timeAgo(ms: number) {
  const seconds = Math.floor((Date.now() - ms) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function ActivityView() {
  const globalUser = useAppStore(state => state.user);
  const { location } = useAppStore();
  const navigate = useNavigate();

  useRealtimeLocation(); // Ensures location is active

  const { data: user } = useQuery({
    queryKey: ['userProfile', globalUser?.id],
    queryFn: () => fetchUser(globalUser!.id),
    enabled: !!globalUser?.id,
  });

  const { data: userCommunities = [] } = useQuery({
    queryKey: ['userCommunities', globalUser?.id],
    queryFn: () => fetchUserCommunities(globalUser!.id),
    enabled: !!globalUser?.id,
  });

  const { data: trendingCommunities = [] } = useQuery({
    queryKey: ['trendingCommunities'],
    queryFn: fetchTrendingCommunities,
  });

  const { data: nearbyData } = useQuery({
    queryKey: ['nearbyCommunities', location?.lat, location?.lng],
    queryFn: () => fetchNearbyCommunities(location),
    enabled: !!location,
  });

  const nearbyCommunities = nearbyData?.nearby || [];
  const needsHeroes = nearbyData?.needsHeroes || [];

  const { data: userIssues = [] } = useQuery({
    queryKey: ['userIssues', globalUser?.id],
    queryFn: () => fetchUserIssues(globalUser!.id),
    enabled: !!globalUser?.id,
  });

  const { data: verifiedIssues = [] } = useQuery({
    queryKey: ['userVerifiedIssues', globalUser?.id],
    queryFn: () => fetchUserVerifiedIssues(globalUser!.id),
    enabled: !!globalUser?.id,
  });

  const level = user?.level || 1;
  const xp = user?.xp || 0;
  const nextLevelXp = level * 1000;
  const progress = Math.min((xp / nextLevelXp) * 100, 100);
  const streak = user?.streak || 0;

  // Build dynamic timeline
  const timelineItems = [];
  
  userIssues.forEach(issue => {
    timelineItems.push({
      id: `report-${issue.id}`,
      type: 'report',
      title: 'Report Submitted',
      description: issue.title,
      time: issue.createdAt,
      icon: <Map size={16} className="text-white" />,
      color: 'bg-blue-500',
      xp: '+50 XP'
    });

    if (issue.status === 'Resolved' || issue.status === 'Closed') {
      timelineItems.push({
        id: `resolve-${issue.id}`,
        type: 'resolve',
        title: 'Issue Resolved',
        description: `Your report "${issue.title}" was resolved`,
        time: issue.resolvedAt || (issue.createdAt + 86400000), // fallback fake time if missing
        icon: <CheckCircle size={16} className="text-white" />,
        color: 'bg-emerald-500',
        xp: '+150 XP'
      });
    }
  });

  verifiedIssues.forEach(issue => {
    // Only add if not reported by user to avoid duplicate timeline feel, or just add
    if (issue.authorId !== globalUser?.id) {
      timelineItems.push({
        id: `verify-${issue.id}`,
        type: 'verify',
        title: 'Verification',
        description: `Verified "${issue.title}"`,
        time: issue.createdAt + 3600000, // offset slightly as we don't store verification time
        icon: <ShieldCheck size={16} className="text-white" />,
        color: 'bg-purple-500',
        xp: '+20 XP'
      });
    }
  });

  timelineItems.sort((a, b) => b.time - a.time);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <div className="flex flex-col bg-[#0A0A0B] min-h-screen text-white font-sans overflow-x-hidden">
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="px-5 pt-8 pb-20 space-y-8"
      >
        {/* 1. Greeting */}
        <motion.div variants={itemVariants} className="space-y-1">
          <p className="text-zinc-500 text-sm font-medium">Good Morning</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {user?.displayName?.split(' ')[0] || 'Citizen'}
          </h1>
        </motion.div>

        {/* 2. XP Progress Ring & Stats (Apple Fitness Style) */}
        <motion.div variants={itemVariants} className="flex items-center gap-6">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            {/* SVG Progress Ring */}
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#18181B"
                strokeWidth="8"
              />
              <motion.circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#00C853"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="251.2"
                initial={{ strokeDashoffset: 251.2 }}
                animate={{ strokeDashoffset: 251.2 - (251.2 * progress) / 100 }}
                transition={{ duration: 1.5, type: 'spring', bounce: 0.2 }}
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-xs text-zinc-500 font-medium">Level</span>
              <span className="text-xl font-bold">{level}</span>
            </div>
          </div>

          <div className="flex-1 space-y-4">
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-sm font-medium">XP Progress</span>
                <span className="text-xs text-zinc-500">{xp} / {nextLevelXp}</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-white rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1 }}
                />
              </div>
            </div>
            
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center">
                  <Flame size={16} className="text-orange-500" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{streak}</div>
                  <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Streak</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Target size={16} className="text-blue-500" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{userIssues.length}</div>
                  <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Reports</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* 3. Community Impact (Clean minimal grid) */}
        <motion.div variants={itemVariants} className="space-y-4">
          <h2 className="text-sm font-medium text-zinc-400">Impact</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-[20px] bg-zinc-900/50 border border-zinc-800/50">
              <TrendingUp size={20} className="text-emerald-500 mb-2" />
              <div className="text-2xl font-semibold mb-0.5">{user?.contributionScore || 0}</div>
              <div className="text-xs text-zinc-500 font-medium">Civic Score</div>
            </div>
            <div className="p-4 rounded-[20px] bg-zinc-900/50 border border-zinc-800/50">
              <CheckCircle size={20} className="text-purple-500 mb-2" />
              <div className="text-2xl font-semibold mb-0.5">{verifiedIssues.length}</div>
              <div className="text-xs text-zinc-500 font-medium">Verifications</div>
            </div>
          </div>
        </motion.div>

        {/* Community Discovery */}
        {userCommunities.length > 0 ? (
          <motion.div variants={itemVariants} className="space-y-4">
            <h2 className="text-sm font-medium text-zinc-400">Your Communities</h2>
            <div className="flex overflow-x-auto gap-4 pb-4 -mx-5 px-5 snap-x hide-scrollbar">
              {userCommunities.map(comm => (
                <div 
                  key={comm.id}
                  onClick={() => navigate(`/community/${comm.communityId}`)}
                  className="shrink-0 w-64 p-5 rounded-[24px] bg-zinc-900 border border-zinc-800 snap-center cursor-pointer hover:bg-zinc-800/80 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Map size={18} className="text-blue-500" />
                    <h3 className="font-semibold text-lg text-white truncate">{comm.communityName}</h3>
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-2xl font-bold">{comm.xp}</div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">Community XP</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ) : nearbyCommunities.length > 0 ? (
          <motion.div variants={itemVariants} className="space-y-4">
            <h2 className="text-sm font-medium text-zinc-400">Communities Around You</h2>
            <div className="flex overflow-x-auto gap-4 pb-4 -mx-5 px-5 snap-x hide-scrollbar">
              {nearbyCommunities.map(comm => (
                <div 
                  key={comm.id}
                  onClick={() => navigate(`/community/${comm.id}`)}
                  className="shrink-0 w-64 p-5 rounded-[24px] bg-zinc-900 border border-zinc-800 snap-center cursor-pointer hover:bg-zinc-800/80 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Map size={18} className="text-blue-500" />
                    <h3 className="font-semibold text-lg text-white truncate">{comm.name}</h3>
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-2xl font-bold">{comm.healthScore}</div>
                      <div className="text-[10px] text-emerald-500 uppercase tracking-wider font-medium">Health Score</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold">{comm.totalMembers}</div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">Members</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div variants={itemVariants} className="bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/20 rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Star size={80} className="text-orange-500" />
            </div>
            <h3 className="font-bold text-white text-lg mb-2">🌟 You're about to become the first Community Hero in your area!</h3>
            <p className="text-sm text-zinc-400 mb-6 relative z-10">
              We couldn't find an existing community near your location. Report your first issue to automatically create your area's community.
            </p>
            
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 text-sm font-medium">
                <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-500">🏅</div>
                Founder Badge
              </div>
              <div className="flex items-center gap-3 text-sm font-medium">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">⭐</div>
                250 Bonus XP
              </div>
              <div className="flex items-center gap-3 text-sm font-medium">
                <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-500">👑</div>
                Permanent Founder Status
              </div>
            </div>
            
            <button 
              onClick={() => navigate('/report')}
              className="w-full py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition-colors relative z-10"
            >
              Report First Issue
            </button>
          </motion.div>
        )}

        {needsHeroes.length > 0 && (
          <motion.div variants={itemVariants} className="space-y-4">
            <h2 className="text-sm font-medium text-red-400 flex items-center gap-2"><Flame size={16} /> Needs Heroes</h2>
            <div className="flex overflow-x-auto gap-4 pb-4 -mx-5 px-5 snap-x hide-scrollbar">
              {needsHeroes.map(comm => (
                <div 
                  key={comm.id}
                  onClick={() => navigate(`/community/${comm.id}`)}
                  className="shrink-0 w-64 p-5 rounded-[24px] bg-red-950/20 border border-red-900/30 snap-center cursor-pointer hover:bg-red-900/40 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Map size={18} className="text-red-400" />
                    <h3 className="font-semibold text-lg text-white truncate">{comm.name}</h3>
                  </div>
                  <p className="text-xs text-red-200/60 mb-3">Become one of the first contributors and help improve your neighborhood.</p>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-xl font-bold text-red-400">{comm.totalReports - comm.resolvedReports}</div>
                      <div className="text-[10px] text-red-500/80 uppercase tracking-wider font-bold">Pending Issues</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div variants={itemVariants} className="space-y-4">
          <h2 className="text-sm font-medium text-zinc-400">Explore Communities</h2>
          {trendingCommunities.length > 0 && (
            <div className="flex overflow-x-auto gap-4 pb-4 -mx-5 px-5 snap-x hide-scrollbar">
              {trendingCommunities.map(comm => (
                <div 
                  key={comm.id}
                  onClick={() => navigate(`/community/${comm.id}`)}
                  className="shrink-0 w-64 p-5 rounded-[24px] bg-zinc-900 border border-zinc-800 snap-center cursor-pointer hover:bg-zinc-800/80 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Map size={18} className="text-blue-500" />
                    <h3 className="font-semibold text-lg text-white truncate">{comm.name}</h3>
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="text-2xl font-bold">{comm.healthScore}</div>
                      <div className="text-[10px] text-emerald-500 uppercase tracking-wider font-medium">Health Score</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold">{comm.totalMembers}</div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider font-medium">Members</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* 4. Activity Timeline (Linear style) */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-zinc-400">Recent Activity</h2>
          </div>
          
          <div className="space-y-0.5">
            {timelineItems.length === 0 ? (
              <div className="py-8 text-center text-zinc-500 text-sm">
                No activity yet. Start reporting!
              </div>
            ) : (
              timelineItems.slice(0, 10).map((item, i) => (
                <motion.div 
                  key={item.id + i}
                  variants={itemVariants}
                  className="group flex gap-4 p-3 -mx-3 rounded-2xl hover:bg-zinc-900/50 transition-colors cursor-default"
                >
                  <div className={`mt-1 w-8 h-8 rounded-full ${item.color} flex items-center justify-center shrink-0`}>
                    {item.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-sm font-medium text-white truncate">{item.title}</span>
                      <span className="text-xs text-zinc-500 shrink-0">{timeAgo(item.time)}</span>
                    </div>
                    <div className="text-sm text-zinc-400 truncate">{item.description}</div>
                  </div>
                  {item.xp && (
                    <div className="flex items-center shrink-0">
                      <span className="text-xs font-medium text-emerald-500">{item.xp}</span>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </motion.div>

      </motion.div>
    </div>
  );
}

// Ensure Goal is properly referenced
function Target(props: any) {
  return <Goal {...props} />;
}
