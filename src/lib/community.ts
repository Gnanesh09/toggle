import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, orderBy, limit, increment } from 'firebase/firestore';
import { db } from './firebase';
import { Community, CommunityMember, Location, UserProfile } from '../types';

export const reverseGeocode = async (location: Location) => {
  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
  
  if (mapboxToken && mapboxToken !== 'YOUR_MAPBOX_TOKEN') {
    try {
      const res = await fetch(`https://api.mapbox.com/search/geocode/v6/reverse?longitude=${location.lng}&latitude=${location.lat}&access_token=${mapboxToken}`);
      const data = await res.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const ctx = feature.properties?.context || {};
        
        return {
          name: ctx.neighborhood?.name || ctx.locality?.name || ctx.place?.name || 'Unknown Area',
          suburb: ctx.locality?.name || '',
          city: ctx.place?.name || '',
          district: ctx.district?.name || '',
          state: ctx.region?.name || '',
          country: ctx.country?.name || '',
          postalCode: ctx.postcode?.id || ''
        };
      }
    } catch (e) {
      console.error("Mapbox reverse geocoding failed", e);
    }
  }

  // Fallback to OSM Nominatim
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${location.lat}&lon=${location.lng}&format=json`, {
      headers: {
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent': 'CommunityHeroAI/1.0'
      }
    });
    const data = await res.json();
    const address = data.address || {};
    
    return {
      name: address.suburb || address.neighbourhood || address.residential || address.city_district || address.town || address.city || 'Unknown Area',
      suburb: address.suburb || '',
      city: address.city || address.town || address.village || '',
      district: address.state_district || '',
      state: address.state || '',
      country: address.country || '',
      postalCode: address.postcode || ''
    };
  } catch (e) {
    console.error("OSM reverse geocoding failed", e);
    return {
      name: 'Unknown Area',
      suburb: '',
      city: '',
      district: '',
      state: '',
      country: '',
      postalCode: ''
    };
  }
};

export const getOrCreateCommunity = async (location: Location): Promise<Community | null> => {
  const geoData = await reverseGeocode(location);
  if (!geoData || geoData.name === 'Unknown Area') return null;

  const communityId = `community_${geoData.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const commRef = doc(db, 'communities', communityId);
  const commSnap = await getDoc(commRef);

  if (commSnap.exists()) {
    return commSnap.data() as Community;
  }

  const newCommunity: Community = {
    id: communityId,
    name: geoData.name,
    suburb: geoData.suburb,
    ward: geoData.district || geoData.suburb, // Approximation
    city: geoData.city,
    district: geoData.district,
    state: geoData.state,
    country: geoData.country,
    postalCode: geoData.postalCode,
    createdAt: Date.now(),
    totalMembers: 0,
    totalReports: 0,
    resolvedReports: 0,
    healthScore: 85, // Default start
    location,
  };

  await setDoc(commRef, newCommunity);
  return newCommunity;
};

export const joinCommunity = async (userId: string, community: Community, actionType: 'report' | 'verify') => {
  const memberId = `${userId}_${community.id}`;
  const memberRef = doc(db, 'community_members', memberId);
  const memberSnap = await getDoc(memberRef);

  const xpEarned = actionType === 'report' ? 50 : 20;

  if (memberSnap.exists()) {
    // Update existing member
    await updateDoc(memberRef, {
      xp: increment(xpEarned),
      issuesReported: increment(actionType === 'report' ? 1 : 0),
      issuesVerified: increment(actionType === 'verify' ? 1 : 0)
    });
  } else {
    // Create new member
    const newMember: CommunityMember = {
      id: memberId,
      userId,
      communityId: community.id,
      communityName: community.name,
      xp: xpEarned,
      issuesReported: actionType === 'report' ? 1 : 0,
      issuesVerified: actionType === 'verify' ? 1 : 0,
      joinedAt: Date.now()
    };
    await setDoc(memberRef, newMember);

    // Update community member count
    const commRef = doc(db, 'communities', community.id);
    await updateDoc(commRef, {
      totalMembers: increment(1)
    });
  }
};

export const fetchUserCommunities = async (userId: string): Promise<CommunityMember[]> => {
  const membersCol = collection(db, 'community_members');
  const q = query(membersCol, where('userId', '==', userId), orderBy('xp', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as CommunityMember);
};

export const fetchTrendingCommunities = async (): Promise<Community[]> => {
  const commCol = collection(db, 'communities');
  const q = query(commCol, orderBy('healthScore', 'desc'), limit(10));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as Community);
};

export const fetchCommunity = async (communityId: string): Promise<Community | null> => {
  const commRef = doc(db, 'communities', communityId);
  const snap = await getDoc(commRef);
  if (!snap.exists()) return null;
  
  const comm = snap.data() as Community;
  
  // Calculate dynamic health score
  let dynamicHealthScore = 85;
  if (comm.totalReports > 0) {
    const resolutionRate = comm.resolvedReports / comm.totalReports;
    // Base 50 + up to 50 based on resolution rate
    dynamicHealthScore = Math.min(100, Math.max(0, Math.round(50 + (resolutionRate * 50))));
  }

  return { ...comm, healthScore: dynamicHealthScore };
};

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const fetchNearbyCommunities = async (location: Location | null): Promise<{ nearby: Community[], needsHeroes: Community[] }> => {
  const commCol = collection(db, 'communities');
  const snap = await getDocs(commCol);
  let communities = snap.docs.map(d => d.data() as Community);

  if (location) {
    // Sort by distance
    communities.sort((a, b) => {
      const distA = a.location ? getDistanceFromLatLonInKm(location.lat, location.lng, a.location.lat, a.location.lng) : Infinity;
      const distB = b.location ? getDistanceFromLatLonInKm(location.lat, location.lng, b.location.lat, b.location.lng) : Infinity;
      return distA - distB;
    });
    
    // Filter to those reasonably close (e.g., within 50km) for 'nearby'
    communities = communities.filter(c => {
      if (!c.location) return false;
      const dist = getDistanceFromLatLonInKm(location.lat, location.lng, c.location.lat, c.location.lng);
      return dist <= 50;
    });
  }

  // Needs Heroes: low members or low resolution rate
  const needsHeroes = [...communities].filter(c => c.totalMembers < 10 || (c.totalReports > 0 && (c.resolvedReports / c.totalReports) < 0.2))
    .sort((a, b) => a.totalMembers - b.totalMembers)
    .slice(0, 5);

  return {
    nearby: communities.slice(0, 10),
    needsHeroes
  };
};

export const fetchCommunityLeaderboard = async (communityId: string): Promise<(CommunityMember & { userProfile?: UserProfile })[]> => {
  const membersCol = collection(db, 'community_members');
  const q = query(membersCol, where('communityId', '==', communityId), orderBy('xp', 'desc'), limit(10));
  const snap = await getDocs(q);
  
  const members = snap.docs.map(d => d.data() as CommunityMember);
  
  // Fetch user profiles for the leaderboard
  const enrichedMembers = await Promise.all(members.map(async (member) => {
    const userRef = doc(db, 'users', member.userId);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      return { ...member, userProfile: userSnap.data() as UserProfile };
    }
    return member;
  }));
  
  return enrichedMembers;
};
