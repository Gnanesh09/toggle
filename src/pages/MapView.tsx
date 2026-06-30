import React, { useState, useEffect, useMemo, useRef } from 'react';
import Map, { Marker, MapRef } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useQuery } from '@tanstack/react-query';
import { fetchIssues } from '../lib/api';
import { useAppStore } from '../store';
import { useNavigate } from 'react-router';
import { LocateFixed, AlertTriangle, Droplets, Trash2, Lightbulb, MapPin, ChevronRight } from 'lucide-react';

function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

const CategoryIcon = ({ category, className }: { category: string, className?: string }) => {
  switch (category) {
    case 'Road Damage': return <AlertTriangle className={className} />;
    case 'Water Leakage': return <Droplets className={className} />;
    case 'Garbage': return <Trash2 className={className} />;
    case 'Streetlight': return <Lightbulb className={className} />;
    default: return <MapPin className={className} />;
  }
};

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'Road Damage': return 'bg-[#FF3366] text-white border-[#FF3366]';
    case 'Water Leakage': return 'bg-[#00BFFF] text-white border-[#00BFFF]';
    case 'Garbage': return 'bg-[#9D4EDD] text-white border-[#9D4EDD]';
    case 'Streetlight': return 'bg-[#FFFC00] text-black border-[#FFFC00]';
    default: return 'bg-[#FF3366] text-white border-[#FF3366]';
  }
};

const getCategoryColorNoBorder = (category: string) => {
  switch (category) {
    case 'Road Damage': return 'bg-[#FF3366]';
    case 'Water Leakage': return 'bg-[#00BFFF]';
    case 'Garbage': return 'bg-[#9D4EDD]';
    case 'Streetlight': return 'bg-[#FFFC00]';
    default: return 'bg-[#FF3366]';
  }
};

export default function MapView() {
  const navigate = useNavigate();
  const { currentLocation, setCurrentLocation, isLocationLoading, setLocationLoading, activeUsersLocations } = useAppStore();
  
  const mapRef = useRef<MapRef>(null);
  const initialCenterSet = useRef(false);

  const { data: issues = [] } = useQuery({
    queryKey: ['issues'],
    queryFn: fetchIssues,
  });

  useEffect(() => {
    if (!currentLocation) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
            setCurrentLocation(loc);
            if (!initialCenterSet.current && mapRef.current) {
              mapRef.current.flyTo({ center: [loc.lng, loc.lat], zoom: 13, duration: 0 });
              initialCenterSet.current = true;
            }
            setLocationLoading(false);
          },
          () => {
            setLocationLoading(false);
          }
        );
      } else {
        setLocationLoading(false);
      }
    } else if (!initialCenterSet.current && mapRef.current) {
      mapRef.current.flyTo({ center: [currentLocation.lng, currentLocation.lat], zoom: 13, duration: 0 });
      initialCenterSet.current = true;
      setLocationLoading(false);
    }
  }, [currentLocation, setCurrentLocation, setLocationLoading]);

  const handleLocateMe = () => {
    setLocationLoading(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setCurrentLocation(loc);
          mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 14, duration: 1000 });
          setLocationLoading(false);
        },
        () => {
          if (currentLocation) {
            mapRef.current?.flyTo({ center: [currentLocation.lng, currentLocation.lat], zoom: 14, duration: 1000 });
          }
          setLocationLoading(false);
        }
      );
    } else {
      setLocationLoading(false);
    }
  };

  const localIssues = useMemo(() => {
    if (!currentLocation) return [];
    return issues.filter(issue => {
      const dist = getDistanceInKm(currentLocation.lat, currentLocation.lng, issue.location.lat, issue.location.lng);
      return dist <= 5;
    });
  }, [issues, currentLocation]);

  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

  if (!mapboxToken || mapboxToken === 'YOUR_MAPBOX_TOKEN') {
    return (
      <div className="flex flex-col items-center justify-center w-full h-[calc(100vh-4rem)] bg-zinc-950 text-white p-6 text-center">
        <MapPin size={48} className="text-[#6C63FF] mb-4" />
        <h2 className="text-xl font-bold mb-2">Mapbox Token Required</h2>
        <p className="text-zinc-400 max-w-sm text-sm">
          Please add <code className="bg-zinc-800 px-1 py-0.5 rounded text-zinc-200">VITE_MAPBOX_ACCESS_TOKEN</code> to your environment variables to view the map.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] bg-zinc-950 flex flex-col">
      <div className="flex-1 relative">
        <Map
          ref={mapRef}
          initialViewState={{
            longitude: currentLocation?.lng || -122.4194,
            latitude: currentLocation?.lat || 37.7749,
            zoom: 13
          }}
          mapStyle="mapbox://styles/mapbox/dark-v11"
          mapboxAccessToken={mapboxToken}
        >
          {currentLocation && (
            <Marker longitude={currentLocation.lng} latitude={currentLocation.lat} anchor="center">
              <div className="w-6 h-6 bg-[#6C63FF] border-[3px] border-white rounded-full shadow-lg relative flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-[#6C63FF] animate-ping opacity-70"></div>
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
              </div>
            </Marker>
          )}

          {activeUsersLocations && activeUsersLocations.map((otherUser) => (
            <Marker 
              key={otherUser.userId} 
              longitude={otherUser.lng} 
              latitude={otherUser.lat} 
              anchor="center"
            >
              <div className="flex flex-col items-center justify-center relative">
                <div className="w-6 h-6 bg-emerald-500 border-[3px] border-white rounded-full shadow-lg relative flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75"></div>
                  {otherUser.userAvatar ? (
                    <img src={otherUser.userAvatar} alt={otherUser.userName} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                  )}
                </div>
                <div className="mt-1 bg-zinc-900/95 border border-white/10 px-1.5 py-0.5 rounded-md shadow-md">
                  <p className="text-[9px] font-black text-emerald-400 whitespace-nowrap uppercase tracking-wider">{otherUser.userName}</p>
                </div>
              </div>
            </Marker>
          ))}

          {issues.map((issue) => (
            <Marker 
              key={issue.id}
              longitude={issue.location.lng} 
              latitude={issue.location.lat}
              anchor="bottom"
              onClick={e => {
                e.originalEvent.stopPropagation();
                navigate(`/issue/${issue.id}`);
              }}
            >
              <div className="cursor-pointer group flex flex-col items-center">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-xl border-2 backdrop-blur-md transition-transform group-hover:scale-110 ${getCategoryColor(issue.category)}`}>
                  <CategoryIcon category={issue.category} className="w-5 h-5" />
                </div>
                <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-white/80 mt-[-2px]"></div>
              </div>
            </Marker>
          ))}
        </Map>
      </div>

      {/* Floating Locate Button */}
      <button 
        onClick={handleLocateMe}
        className="absolute bottom-[220px] right-4 w-12 h-12 bg-zinc-900/90 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-center shadow-2xl text-white active:scale-95 transition-transform z-10"
      >
        <LocateFixed size={20} className={isLocationLoading ? 'animate-spin text-[#6C63FF]' : 'text-[#6C63FF]'} />
      </button>

      {/* Local Reports Horizontal Slider */}
      <div className="absolute bottom-4 inset-x-0 z-10 pointer-events-none">
        <div className="px-4 mb-3 flex items-center justify-between pointer-events-auto">
          <div>
            <h3 className="text-white font-bold tracking-tight">Reports in your area</h3>
            <p className="text-zinc-400 text-xs font-medium">Within 5km radius</p>
          </div>
          <div className="bg-[#6C63FF]/20 text-[#6C63FF] px-3 py-1 rounded-full text-xs font-bold border border-[#6C63FF]/30">
            {localIssues.length} found
          </div>
        </div>
        
        <div className="flex overflow-x-auto gap-4 px-4 pb-4 snap-x snap-mandatory hide-scrollbar pointer-events-auto">
          {localIssues.map(issue => (
            <div 
              key={issue.id} 
              onClick={() => navigate(`/issue/${issue.id}`)}
              className="w-[85vw] max-w-[340px] shrink-0 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-3xl p-3 flex gap-3 snap-center cursor-pointer active:scale-95 transition-transform shadow-2xl"
            >
              <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-zinc-800 border border-white/5 relative">
                {issue.imageUrl ? (
                  <img src={issue.imageUrl} alt={issue.title} className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center ${getCategoryColorNoBorder(issue.category)} opacity-80`}>
                    <CategoryIcon category={issue.category} className="w-8 h-8 text-black/20" />
                  </div>
                )}
              </div>
              <div className="flex flex-col justify-center flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <div className={`w-2 h-2 rounded-full ${getCategoryColorNoBorder(issue.category)}`}></div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 truncate">
                    {issue.category}
                  </span>
                </div>
                <h4 className="text-white font-bold text-sm tracking-tight truncate leading-tight mb-1">{issue.title}</h4>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xs text-zinc-500 font-medium">{issue.severity}/10 Severity</span>
                  <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center">
                    <ChevronRight size={14} className="text-zinc-400" />
                  </div>
                </div>
              </div>
            </div>
          ))}

          {localIssues.length === 0 && (
            <div className="w-[calc(100vw-32px)] shrink-0 bg-zinc-900/80 backdrop-blur-md border border-white/10 rounded-3xl p-6 flex flex-col items-center justify-center text-center snap-center">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mb-3">
                <MapPin size={20} className="text-emerald-500" />
              </div>
              <p className="text-white font-bold text-sm">You're all clear!</p>
              <p className="text-zinc-400 text-xs mt-1">No incidents reported within 5km of your location.</p>
            </div>
          )}
        </div>
      </div>

      {/* Header Overlay */}
      <div className="absolute top-0 inset-x-0 p-4 pointer-events-none bg-gradient-to-b from-black/80 via-black/40 to-transparent pt-6 pb-12 z-10">
        <div className="flex items-center justify-between pointer-events-auto">
          <h1 className="text-xl font-bold font-sans tracking-tight text-white drop-shadow-lg">CivicMap</h1>
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[11px] font-bold text-white uppercase tracking-wider">Live</span>
          </div>
        </div>
      </div>
      
      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
