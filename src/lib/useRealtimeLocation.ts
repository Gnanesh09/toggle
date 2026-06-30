import { useEffect, useRef } from 'react';
import { useAppStore, ActiveUserLocation } from '../store';

export function useRealtimeLocation() {
  const { user, setCurrentLocation, setLocationLoading, setActiveUsersLocations } = useAppStore();
  const socketRef = useRef<WebSocket | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
      return;
    }

    const sendLocation = (loc: { lat: number, lng: number }) => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          type: 'update_location',
          userId: user.id,
          userName: user.displayName,
          userAvatar: user.photoURL,
          lat: loc.lat,
          lng: loc.lng
        }));
      }
    };

    const connectWS = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}`;
      console.log('Connecting to WebSocket:', wsUrl);
      
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connection opened');
        const currLoc = useAppStore.getState().currentLocation;
        if (currLoc) {
          sendLocation(currLoc);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'init_locations') {
            const users = (data.users as ActiveUserLocation[]).filter(u => u.userId !== user.id);
            setActiveUsersLocations(users);
          } else if (data.type === 'user_location_updated') {
            const updatedUser = data.user as ActiveUserLocation;
            if (updatedUser.userId !== user.id) {
              const currentActive = useAppStore.getState().activeUsersLocations;
              const filtered = currentActive.filter(u => u.userId !== updatedUser.userId);
              setActiveUsersLocations([...filtered, updatedUser]);
            }
          }
        } catch (err) {
          console.error('Error parsing WS event', err);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket connection closed, retrying in 5 seconds...');
        setTimeout(() => {
          if (useAppStore.getState().user) {
            connectWS();
          }
        }, 5000);
      };

      ws.onerror = () => {
        // Silently handle websocket errors, retry logic is in onclose
      };
    };

    connectWS();

    if ('geolocation' in navigator) {
      setLocationLoading(true);
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setCurrentLocation(loc);
          setLocationLoading(false);
          sendLocation(loc);
        },
        (error) => {
          console.warn('Geolocation unavailable or denied:', error.message);
          setLocationLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      setLocationLoading(false);
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [user, setCurrentLocation, setLocationLoading, setActiveUsersLocations]);
}
