import React, { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router';
import { fetchIssueById, likeIssue, verifyIssue, submitResolutionFeedback } from '../lib/api';
import { 
  ChevronLeft, MapPin, Heart, BadgeCheck, MoreHorizontal, 
  Clock, ShieldAlert, Bot, Users, Landmark, AlertTriangle, ArrowRight, X, Star
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

type TabType = 'details' | 'ai' | 'community';

import { useAppStore } from '../store';

export default function IssueDetailView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAppStore(state => state.user);
  
  const { data: issue, isLoading } = useQuery({
    queryKey: ['issue', id],
    queryFn: () => fetchIssueById(id!),
    enabled: !!id,
  });

  const [activeTab, setActiveTab] = useState<TabType>('details');
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'fixed' | 'not_fixed' | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const likeMutation = useMutation({
    mutationFn: () => likeIssue(issue!.id, issue!, user!.id),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['issue', id] });
      const previousIssue = queryClient.getQueryData(['issue', id]);
      queryClient.setQueryData(['issue', id], (old: any) => {
        if (!old) return old;
        const likedBy = old.likedBy || [];
        const isLiked = likedBy.includes(user!.id);
        return {
          ...old,
          likes: isLiked ? (old.likes || 1) - 1 : (old.likes || 0) + 1,
          likedBy: isLiked ? likedBy.filter((uid: string) => uid !== user!.id) : [...likedBy, user!.id]
        };
      });
      return { previousIssue };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['issue', id], context?.previousIssue);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', id] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: () => verifyIssue(issue!.id, issue!, user!.id),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['issue', id] });
      const previousIssue = queryClient.getQueryData(['issue', id]);
      queryClient.setQueryData(['issue', id], (old: any) => {
        if (!old) return old;
        const verifiedBy = old.verifiedBy || [];
        const isVerified = verifiedBy.includes(user!.id);
        return {
          ...old,
          verificationCount: isVerified ? (old.verificationCount || 1) - 1 : (old.verificationCount || 0) + 1,
          verifiedBy: isVerified ? verifiedBy.filter((uid: string) => uid !== user!.id) : [...verifiedBy, user!.id]
        };
      });
      return { previousIssue };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['issue', id], context?.previousIssue);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', id] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const hasLiked = user && issue?.likedBy?.includes(user.id) ? true : false;
  const hasVerified = user && issue?.verifiedBy?.includes(user.id) ? true : false;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex flex-col items-center justify-center text-zinc-500">
        <div className="w-10 h-10 border-4 border-zinc-900 border-t-[#FF3366] rounded-full animate-spin mb-4" />
        <span className="text-xs uppercase font-bold tracking-wider">Locating report...</span>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="min-h-screen bg-[#0A0A0B] flex flex-col items-center justify-center text-zinc-500">
        <AlertTriangle size={32} className="text-[#FF9933] mb-2" />
        <p className="font-bold text-white">Report unavailable</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-xs font-bold text-[#FF3366]">Go Back</button>
      </div>
    );
  }

  const handleLike = () => {
    if (!user || !issue) {
      toast.error('Please login to like issues');
      return;
    }
    likeMutation.mutate();
    if (!hasLiked) toast.success('Incident supported!');
  };

  const handleVerify = () => {
    if (!user || !issue) {
      toast.error('Please login to verify issues');
      return;
    }
    verifyMutation.mutate();
    if (!hasVerified) toast.success('Incident verified!');
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackType || !issue || !user) {
      toast.error('Please login to submit feedback');
      return;
    }
    setIsSubmittingFeedback(true);
    try {
      await submitResolutionFeedback(
        issue.id,
        user.id,
        feedbackType === 'fixed',
        feedbackRating,
        feedbackComment,
        issue
      );
      toast.success('Thank you for verifying!');
      setShowFeedbackModal(false);
      queryClient.invalidateQueries({ queryKey: ['issue', id] });
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['userProfile', user.id] });
    } catch (err) {
      toast.error('Failed to submit verification');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const openFeedback = (type: 'fixed' | 'not_fixed') => {
    setFeedbackType(type);
    setShowFeedbackModal(true);
  };

  const getGradientForCategory = (category: string) => {
    switch (category) {
      case 'Road Damage': return 'from-[#FF3366] to-[#FF9933]';
      case 'Water Leakage': return 'from-[#00BFFF] to-[#0055FF]';
      case 'Garbage': return 'from-[#9D4EDD] to-[#FF007F]';
      case 'Streetlight': return 'from-[#FFFC00] to-[#FF9900]';
      default: return 'from-[#FF3366] to-[#9D4EDD]';
    }
  };

  const totalLikes = issue.likes;
  const totalVerifications = issue.verificationCount;

  return (
    <div className="flex flex-col bg-[#0A0A0B] text-white font-sans relative">
      
      {/* 1. Transparent Floating Header on top of image */}
      <div className="absolute top-0 inset-x-0 z-20 px-5 py-4 flex items-center justify-between pointer-events-none">
        <button 
          onClick={() => navigate(-1)} 
          className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white active:scale-95 transition-transform pointer-events-auto"
        >
          <ChevronLeft size={20} />
        </button>
        
        <h1 className="text-sm font-semibold text-white drop-shadow-md">
          Incident #{issue.id.slice(0, 6).toUpperCase()}
        </h1>

        <button className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white pointer-events-auto">
          <MoreHorizontal size={18} />
        </button>
      </div>

      {/* 2. Netflix Full-Horizontal Image Banner */}
      <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] bg-zinc-950">
        {issue.imageUrl ? (
          <img src={issue.imageUrl} alt={issue.title} className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${getGradientForCategory(issue.category)} flex flex-col justify-center px-8 pt-12`}>
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mb-3">
              <ShieldAlert size={28} className="text-white" />
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-white leading-tight drop-shadow-xl">
              {issue.title}
            </h2>
          </div>
        )}
        {/* Soft bottom drop gradient blending image with the background */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/60 to-transparent pointer-events-none" />
        
        {/* Floating category badge inside bottom-right of image */}
        <div className="absolute bottom-5 right-5">
          <span className="px-3.5 py-1.5 rounded-full text-[11px] font-medium bg-black/60 backdrop-blur-md border border-white/10 shadow-lg text-[#FFFC00]">
            #{issue.category.replace(/\s+/g, '')}
          </span>
        </div>
      </div>

      {/* 3. Main Content Wrapper */}
      <div className="px-5 space-y-6 mt-2">
        
        {issue.status === 'Pending Community Verification' && (
          <div className="bg-[#6C63FF]/10 border border-[#6C63FF]/30 p-5 rounded-3xl animate-pulse">
            <h3 className="font-bold text-white mb-2 flex items-center gap-2">
              <ShieldAlert size={18} className="text-[#6C63FF]" />
              Verification Required
            </h3>
            <p className="text-sm text-zinc-300 mb-4">
              The department has marked this issue as resolved. Please verify whether the problem has actually been fixed.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => openFeedback('fixed')}
                className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-colors text-xs flex items-center justify-center gap-2"
              >
                <BadgeCheck size={16} /> Yes, Fixed
              </button>
              <button 
                onClick={() => openFeedback('not_fixed')}
                className="flex-1 bg-zinc-800 hover:bg-[#FF3366]/20 border border-white/10 text-white hover:text-[#FF3366] font-bold py-3 rounded-xl transition-colors text-xs flex items-center justify-center gap-2"
              >
                <AlertTriangle size={16} /> Still Not Fixed
              </button>
            </div>
          </div>
        )}

        {/* Owner/Author Bar with tactile Heart Button on right */}
        <div className="flex items-center justify-between bg-zinc-900/30 border border-zinc-900/80 rounded-3xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-zinc-800/80 border border-zinc-700/50 flex items-center justify-center overflow-hidden">
              <Avatar className="w-11 h-11">
                <AvatarImage src={`https://i.pravatar.cc/150?u=${issue.authorId}`} />
                <AvatarFallback className="bg-zinc-800 text-white font-bold text-sm">{issue.authorName?.charAt(0) || 'U'}</AvatarFallback>
              </Avatar>
            </div>
            <div>
              <p className="text-[11px] font-medium text-zinc-500">Reporter</p>
              <h4 className="text-sm font-bold text-white tracking-tight mt-0.5">{issue.authorName || issue.authorId || 'citizen_reporter'}</h4>
            </div>
          </div>

          <button 
            onClick={handleLike}
            className={`w-12 h-12 rounded-2xl border flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-all shadow-md ${
              hasLiked 
                ? 'bg-[#FF3366] border-[#FF3366] text-white' 
                : 'bg-zinc-900/80 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
            }`}
          >
            <Heart size={16} className={hasLiked ? 'fill-current' : ''} />
            <span className="text-[9px] font-extrabold">{totalLikes}</span>
          </button>
        </div>

        {/* Dual Metrics Pill Bar */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-zinc-900/40 border border-zinc-900/80 p-4 rounded-3xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FF9933]/10 border border-[#FF9933]/20 flex items-center justify-center shrink-0">
              <ShieldAlert size={18} className="text-[#FF9933]" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Severity Score</span>
              <span className="text-sm font-semibold text-white">{issue.severity || '5'}/10 High</span>
            </div>
          </div>

          <div className="bg-zinc-900/40 border border-zinc-900/80 p-4 rounded-3xl flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <BadgeCheck size={18} className="text-emerald-500" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Verifications</span>
              <span className="text-sm font-semibold text-white">{totalVerifications} Verified</span>
            </div>
          </div>
        </div>

        {/* Elegant Tab Selection */}
        <div>
          <div className="flex border-b border-zinc-900 pb-1 mb-4 gap-6">
            {(['details', 'ai', 'community'] as TabType[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-2.5 text-xs font-medium transition-all relative whitespace-nowrap ${
                  activeTab === tab ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {tab === 'details' && 'Details'}
                {tab === 'ai' && 'AI Assessment'}
                {tab === 'community' && 'Community'}
                {activeTab === tab && (
                  <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#FF3366] rounded-full" />
                )}
              </button>
            ))}
          </div>

          {/* Tab Content Display */}
          <div className="min-h-[140px] transition-all">
            {activeTab === 'details' && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight mb-1.5">{issue.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed font-normal">{issue.description}</p>
                </div>

                <div className="flex flex-col gap-2.5 bg-zinc-900/20 border border-zinc-900/60 p-4 rounded-2xl">
                  <div className="flex items-center gap-2.5">
                    <MapPin size={15} className="text-[#FF3366]" />
                    <span className="text-xs font-extrabold text-zinc-300">
                      Latitude: {issue.location.lat.toFixed(5)}, Longitude: {issue.location.lng.toFixed(5)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock size={15} className="text-zinc-500" />
                    <span className="text-xs font-bold text-zinc-500">
                      Reported {formatDistanceToNow(issue.createdAt, { addSuffix: true })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Landmark size={15} className="text-[#00BFFF]" />
                    <span className="text-xs font-extrabold text-zinc-300">
                      Status: <span className="text-white bg-zinc-800 px-2 py-0.5 rounded-md ml-1">{issue.status}</span>
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <Bot size={18} className="text-[#FFFC00]" />
                  <span className="text-xs font-medium text-[#FFFC00]">Automated Coprocessor</span>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="bg-zinc-900/30 border border-zinc-900 rounded-2xl p-3.5 flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-400">Suggested Dept</span>
                    <span className="text-sm font-extrabold text-white">{issue.suggestedDepartment || 'Department of Public Works'}</span>
                  </div>

                  <div className="bg-zinc-900/30 border border-zinc-900 rounded-2xl p-3.5 flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-400">Priority Level</span>
                    <span className="text-sm font-extrabold text-[#FF3366] bg-[#FF3366]/10 px-2.5 py-1 rounded-md border border-[#FF3366]/20">
                      {issue.estimatedPriority || 'High'}
                    </span>
                  </div>

                  <div className="bg-zinc-900/30 border border-zinc-900 rounded-2xl p-3.5 flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-400">Est. Repair Budget</span>
                    <span className="text-sm font-extrabold text-[#FFFC00]">{issue.estimatedCost || '$1,200'}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'community' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center gap-2">
                  <Users size={18} className="text-[#00BFFF]" />
                  <span className="text-xs font-medium text-zinc-400">Local Verified Supporters</span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-900/20 border border-zinc-900/60">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="w-7 h-7 ring-1 ring-zinc-800">
                        <AvatarImage src="https://i.pravatar.cc/150?u=jane" />
                        <AvatarFallback>JD</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-xs font-bold text-white">jane_doe</p>
                        <p className="text-[10px] text-zinc-500">Verified nearby • 20m ago</p>
                      </div>
                    </div>
                    <BadgeCheck size={16} className="text-emerald-500" />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-zinc-900/20 border border-zinc-900/60">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="w-7 h-7 ring-1 ring-zinc-800">
                        <AvatarImage src="https://i.pravatar.cc/150?u=mark" />
                        <AvatarFallback>MC</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-xs font-bold text-white">city_watcher_mark</p>
                        <p className="text-[10px] text-zinc-500">Supported with photos • 1h ago</p>
                      </div>
                    </div>
                    <BadgeCheck size={16} className="text-emerald-500" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 6. Beautiful Sticky Verify Button sitting right above the Bottom Navbar */}
      <div className="sticky bottom-[60px] inset-x-0 p-5 pb-8 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/95 to-transparent z-20 mt-auto">
        <button
          onClick={handleVerify}
          disabled={issue.status === 'Closed' || issue.status === 'Resolved'}
          className={`w-full max-w-md mx-auto h-14 rounded-2xl flex items-center justify-between px-5 font-semibold transition-all active:scale-95 shadow-xl ${
            issue.status === 'Closed' || issue.status === 'Resolved'
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              : hasVerified
                ? 'bg-emerald-500 text-white shadow-emerald-500/10'
                : 'bg-white text-black hover:bg-zinc-100 shadow-white/5'
          }`}
        >
          <span className="text-sm font-semibold">
            {hasVerified ? 'Report Verified' : 'Verify Incident'}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-extrabold uppercase tracking-widest opacity-60">
              {hasVerified ? 'Verified by You' : 'Submit'}
            </span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
              hasVerified ? 'bg-white/20 text-white' : 'bg-black text-white'
            }`}>
              {hasVerified ? <BadgeCheck size={16} /> : <ArrowRight size={16} />}
            </div>
          </div>
        </button>
      </div>

      {/* 7. Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 pb-[80px] sm:pb-4">
          <div className="bg-zinc-900 border border-white/10 rounded-3xl w-full max-w-md overflow-hidden animate-slideUp">
            <div className="flex justify-between items-center p-6 border-b border-white/5">
              <h3 className="font-bold text-white text-lg flex items-center gap-2">
                {feedbackType === 'fixed' ? (
                  <><BadgeCheck size={20} className="text-emerald-500" /> Resolution Feedback</>
                ) : (
                  <><AlertTriangle size={20} className="text-[#FF3366]" /> Issue Unresolved</>
                )}
              </h3>
              <button onClick={() => setShowFeedbackModal(false)} className="text-zinc-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-white mb-3">Rate Resolution Quality</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setFeedbackRating(star)}
                      className="transition-colors"
                    >
                      <Star 
                        size={32} 
                        className={star <= feedbackRating ? 'fill-[#FFFC00] text-[#FFFC00]' : 'text-zinc-700'} 
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-white mb-2">Additional Comments</label>
                <textarea
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Provide more details about your verification..."
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#6C63FF]/50 min-h-[100px] resize-none text-sm"
                />
              </div>

              <div className="bg-[#6C63FF]/10 border border-[#6C63FF]/20 rounded-xl p-4">
                <p className="text-xs text-[#6C63FF] flex items-start gap-2">
                  <Bot size={14} className="mt-0.5 shrink-0" />
                  <span>Images uploaded with feedback will be automatically analyzed by Gemini AI to assess resolution accuracy.</span>
                </p>
              </div>

              <button
                onClick={handleFeedbackSubmit}
                disabled={isSubmittingFeedback}
                className="w-full py-4 rounded-2xl bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition-colors disabled:opacity-50 flex items-center justify-center"
              >
                {isSubmittingFeedback ? 'Submitting...' : 'Submit Verification'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
