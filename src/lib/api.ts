import { collection, getDocs, addDoc, doc, updateDoc, query, orderBy, serverTimestamp, getDoc, setDoc, increment, where } from 'firebase/firestore';
import { db } from './firebase';
import { Issue, Comment, UserProfile } from '../types';

import { getOrCreateCommunity, joinCommunity } from './community';

export const incrementUserStat = async (userId: string, stat: 'issuesReported' | 'issuesVerified' | 'contributionScore', amount: number): Promise<void> => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    [stat]: increment(amount)
  });
};

export const awardXP = async (userId: string, amount: number): Promise<void> => {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) return;

  const userData = userSnap.data();
  let currentXp = userData.xp || 0;
  let currentLevel = userData.level || 1;

  currentXp += amount;
  
  // Calculate level ups
  let nextLevelXp = currentLevel * 1000;
  while (currentXp >= nextLevelXp) {
    currentLevel += 1;
    nextLevelXp = currentLevel * 1000;
  }

  await updateDoc(userRef, {
    xp: currentXp,
    level: currentLevel
  });
};

export const fetchIssues = async (): Promise<Issue[]> => {
  const issuesCol = collection(db, 'issues');
  const q = query(issuesCol, orderBy('createdAt', 'desc'));
  const issueSnapshot = await getDocs(q);
  
  if (issueSnapshot.empty) {
    return [];
  }

  return issueSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Issue[];
};

export const fetchUserIssues = async (userId: string): Promise<Issue[]> => {
  const issuesCol = collection(db, 'issues');
  const q = query(issuesCol, where('authorId', '==', userId), orderBy('createdAt', 'desc'));
  const issueSnapshot = await getDocs(q);
  
  if (issueSnapshot.empty) {
    return [];
  }

  return issueSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Issue[];
};

export const fetchUserVerifiedIssues = async (userId: string): Promise<Issue[]> => {
  const issuesCol = collection(db, 'issues');
  const q = query(issuesCol, where('verifiedBy', 'array-contains', userId), orderBy('createdAt', 'desc'));
  const issueSnapshot = await getDocs(q);
  
  if (issueSnapshot.empty) {
    return [];
  }

  return issueSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Issue[];
};

export const fetchIssueById = async (id: string): Promise<Issue | null> => {
  const issueRef = doc(db, 'issues', id);
  const issueSnap = await getDoc(issueRef);
  if (issueSnap.exists()) {
    return { id: issueSnap.id, ...issueSnap.data() } as Issue;
  }
  return null;
}

export const createIssue = async (issueData: Omit<Issue, 'id'>): Promise<string> => {
  // Try to find community
  const community = await getOrCreateCommunity(issueData.location);
  
  const enrichedIssueData = {
    ...issueData,
    communityId: community ? community.id : undefined,
    communityName: community ? community.name : undefined,
  };
  
  const docRef = await addDoc(collection(db, 'issues'), enrichedIssueData);
  
  if (community) {
    const commRef = doc(db, 'communities', community.id);
    await updateDoc(commRef, {
      totalReports: increment(1)
    });
  }

  if (issueData.authorId) {
    try {
      await incrementUserStat(issueData.authorId, 'issuesReported', 1);
      await incrementUserStat(issueData.authorId, 'contributionScore', 10);
      await awardXP(issueData.authorId, 50); // 50 XP for reporting
      
      if (community) {
        await joinCommunity(issueData.authorId, community, 'report');
      }
    } catch (e) {
      console.error('Failed to increment user stats on issue creation', e);
    }
  }
  return docRef.id;
};

export const updateIssueStatus = async (id: string, status: string): Promise<void> => {
  const issueRef = doc(db, 'issues', id);
  const snap = await getDoc(issueRef);
  
  if (snap.exists()) {
    const issue = snap.data() as Issue;
    const wasResolved = issue.status === 'Resolved' || issue.status === 'Closed';
    const isNowResolved = status === 'Resolved' || status === 'Closed';
    
    if (!wasResolved && isNowResolved && issue.communityId) {
      const commRef = doc(db, 'communities', issue.communityId);
      await updateDoc(commRef, {
        resolvedReports: increment(1)
      }).catch(e => console.error("Failed to update comm stats", e));
    }
  }

  await updateDoc(issueRef, { status });
};

export const updateIssue = async (id: string, data: Partial<Issue>): Promise<void> => {
  const issueRef = doc(db, 'issues', id);
  await updateDoc(issueRef, data);
};

export const verifyIssue = async (id: string, currentIssue: Issue, userId: string): Promise<void> => {
  const issueRef = doc(db, 'issues', id);
  const verifiedBy = currentIssue.verifiedBy || [];
  
  if (verifiedBy.includes(userId)) {
    // Un-verify
    const newVerifiedBy = verifiedBy.filter(uid => uid !== userId);
    await updateDoc(issueRef, { 
      verificationCount: Math.max(0, currentIssue.verificationCount - 1),
      verifiedBy: newVerifiedBy 
    });
    try {
      await incrementUserStat(userId, 'issuesVerified', -1);
      await incrementUserStat(userId, 'contributionScore', -5);
      await awardXP(userId, -20); // Remove XP
    } catch (e) {
      console.error('Failed to decrement stats', e);
    }
  } else {
    // Verify
    await updateDoc(issueRef, { 
      verificationCount: currentIssue.verificationCount + 1,
      verifiedBy: [...verifiedBy, userId] 
    });
    try {
      await incrementUserStat(userId, 'issuesVerified', 1);
      await incrementUserStat(userId, 'contributionScore', 5);
      await awardXP(userId, 20); // 20 XP for verifying
      
      if (currentIssue.communityId) {
        const { fetchCommunity } = await import('./community');
        const community = await fetchCommunity(currentIssue.communityId);
        if (community) {
          await joinCommunity(userId, community, 'verify');
        }
      }
    } catch (e) {
      console.error('Failed to increment stats', e);
    }
  }
};

export const likeIssue = async (id: string, currentIssue: Issue, userId: string): Promise<void> => {
  const issueRef = doc(db, 'issues', id);
  const likedBy = currentIssue.likedBy || [];

  if (likedBy.includes(userId)) {
    // Unlike
    const newLikedBy = likedBy.filter(uid => uid !== userId);
    await updateDoc(issueRef, { 
      likes: Math.max(0, currentIssue.likes - 1),
      likedBy: newLikedBy 
    });
  } else {
    // Like
    await updateDoc(issueRef, { 
      likes: currentIssue.likes + 1,
      likedBy: [...likedBy, userId] 
    });
  }
}

export const registerUser = async (userId: string, username: string, role: 'community' | 'admin'): Promise<UserProfile> => {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  if (userSnap.exists()) {
    throw new Error('User already exists');
  }
  
  const newUser: UserProfile = {
    id: userId,
    displayName: username,
    email: `${userId}@example.com`,
    role,
    contributionScore: 0,
    rank: 'Newcomer',
    issuesReported: 0,
    issuesVerified: 0
  };
  
  await setDoc(userRef, newUser);
  return newUser;
};

export const loginUser = async (userId: string, role: 'community' | 'admin'): Promise<UserProfile> => {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  
  if (userSnap.exists()) {
    const data = userSnap.data() as UserProfile;
    if (data.role !== role) {
      throw new Error(`User is not a ${role}`);
    }
    return data;
  }
  
  throw new Error('User not found');
};

export const fetchUser = async (userId: string): Promise<UserProfile | null> => {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  }
  return null;
};

export const fetchComments = async (issueId: string): Promise<Comment[]> => {
  const commentsCol = collection(db, 'comments');
  // In a real app we would query where('issueId', '==', issueId)
  // To keep the hackathon demo simple and avoid needing compound indexes initially, we fetch all and filter client side
  const q = query(commentsCol, orderBy('createdAt', 'asc'));
  const snap = await getDocs(q);
  
  const allComments = snap.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  })) as Comment[];

  return allComments.filter(c => c.issueId === issueId);
};

export const addComment = async (issueId: string, authorId: string, text: string): Promise<void> => {
  await addDoc(collection(db, 'comments'), {
    issueId,
    authorId,
    text,
    createdAt: Date.now()
  });
};

export const submitResolutionFeedback = async (
  issueId: string,
  authorId: string,
  isFixed: boolean,
  rating: number,
  comment: string,
  currentIssue: Issue
): Promise<void> => {
  await addDoc(collection(db, 'resolution_feedback'), {
    issueId,
    authorId,
    isFixed,
    rating,
    comment,
    createdAt: Date.now()
  });

  const issueRef = doc(db, 'issues', issueId);
  
  if (isFixed) {
    const posVotes = (currentIssue.positiveResolutionVotes || 0) + 1;
    // Require 1 positive vote to close (can be customized)
    if (posVotes >= 1) {
      await updateDoc(issueRef, {
        positiveResolutionVotes: posVotes,
        status: 'Closed'
      });
    } else {
      await updateDoc(issueRef, {
        positiveResolutionVotes: posVotes
      });
    }
  } else {
    const negVotes = (currentIssue.negativeResolutionVotes || 0) + 1;
    const timesReopened = (currentIssue.timesReopened || 0) + 1;
    const failedResolutionCount = (currentIssue.failedResolutionCount || 0) + 1;
    
    // Reopen issue
    await updateDoc(issueRef, {
      negativeResolutionVotes: negVotes,
      status: 'In Progress',
      severity: Math.min(10, currentIssue.severity + 1), // Increase priority
      timesReopened,
      failedResolutionCount
    });
  }
};
