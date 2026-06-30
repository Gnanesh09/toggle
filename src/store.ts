import { create } from 'zustand';
import { UserProfile, Location } from './types';

export interface ActiveUserLocation {
  userId: string;
  userName: string;
  userAvatar?: string;
  lat: number;
  lng: number;
  updatedAt: number;
}

interface AppState {
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  currentLocation: Location | null;
  setCurrentLocation: (location: Location | null) => void;
  isLocationLoading: boolean;
  setLocationLoading: (isLoading: boolean) => void;
  activeUsersLocations: ActiveUserLocation[];
  setActiveUsersLocations: (users: ActiveUserLocation[]) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  currentLocation: null,
  setCurrentLocation: (location) => set({ currentLocation: location }),
  isLocationLoading: true,
  setLocationLoading: (isLoading) => set({ isLocationLoading: isLoading }),
  activeUsersLocations: [],
  setActiveUsersLocations: (users) => set({ activeUsersLocations: users }),
}));
