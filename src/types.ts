export type IssueCategory = 
  | 'Road Damage' 
  | 'Water Leakage' 
  | 'Garbage' 
  | 'Streetlight' 
  | 'Drainage' 
  | 'Illegal Dumping' 
  | 'Broken Infrastructure' 
  | 'Public Safety' 
  | 'Other';

export type IssueStatus = 'Reported' | 'Verified' | 'Assigned' | 'Department Assigned' | 'In Progress' | 'Escalated' | 'Pending Community Verification' | 'Resolved' | 'Closed';

export interface Location {
  lat: number;
  lng: number;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  location: Location;
  imageUrl?: string;
  videoUrl?: string;
  voiceUrl?: string;
  severity: number; // 1-10
  status: IssueStatus;
  impactScore: number;
  authorId: string;
  authorName?: string;
  createdAt: number;
  likes: number;
  likedBy?: string[];
  verificationCount: number;
  verifiedBy?: string[];
  confidenceScore?: number;
  suggestedDepartment?: string;
  estimatedImpact?: string;
  estimatedPriority?: string;
  estimatedCost?: string | number;
  estimatedRepairTime?: string;
  assignedDepartment?: string;
  priority?: string;
  auditTrail?: string[];
  safetyRisk?: string;
  timesReopened?: number;
  failedResolutionCount?: number;
  resolvedAt?: number;
  resolutionImageUrl?: string;
  positiveResolutionVotes?: number;
  negativeResolutionVotes?: number;
  communityId?: string;
  communityName?: string;
}

export interface Community {
  id: string;
  name: string;
  suburb: string;
  ward: string;
  city: string;
  district: string;
  state: string;
  country: string;
  postalCode: string;
  createdAt: number;
  totalMembers: number;
  totalReports: number;
  resolvedReports: number;
  healthScore: number;
  location?: Location;
}

export interface CommunityMember {
  id: string;
  userId: string;
  communityId: string;
  communityName: string;
  xp: number;
  issuesReported: number;
  issuesVerified: number;
  joinedAt: number;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'community' | 'admin';
  contributionScore: number;
  rank: string;
  issuesReported: number;
  issuesVerified: number;
  // Gamification fields
  level?: number;
  xp?: number;
  streak?: number;
  lastLogin?: number;
  coins?: number;
}

export interface ActivityLog {
  id: string;
  userId: string;
  type: 'xp_earned' | 'level_up' | 'badge_unlocked' | 'mission_completed' | 'report_verified' | 'report_resolved';
  title: string;
  description: string;
  xpAmount?: number;
  createdAt: number;
}

export interface Comment {
  id: string;
  issueId: string;
  authorId: string;
  text: string;
  createdAt: number;
}

export interface ResolutionFeedback {
  id: string;
  issueId: string;
  authorId: string;
  isFixed: boolean;
  rating: number; // 1-5
  comment: string;
  imageUrl?: string;
  aiAnalysis?: {
    remainingDamage: string;
    visualImprovement: string;
    confidence: number;
    beforeVsAfterSummary: string;
    estimatedCompletionPercentage: number;
  };
  createdAt: number;
}
