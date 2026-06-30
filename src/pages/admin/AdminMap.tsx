import React, { useState } from 'react';
import Map, { Marker } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useQuery } from '@tanstack/react-query';
import { fetchIssues } from '../../lib/api';
import { ShieldAlert, Droplets, Trash2, Lightbulb, MapPin, Filter, Layers } from 'lucide-react';
import { Issue } from '../../types';

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'Road Damage': return 'bg-[#FF3366] text-white border-[#FF3366]';
    case 'Water Leakage': return 'bg-[#00BFFF] text-white border-[#00BFFF]';
    case 'Garbage': return 'bg-[#9D4EDD] text-white border-[#9D4EDD]';
    case 'Streetlight': return 'bg-[#FFFC00] text-black border-[#FFFC00]';
    default: return 'bg-[#FF3366] text-white border-[#FF3366]';
  }
};

const CategoryIcon = ({ category, className }: { category: string, className?: string }) => {
  switch (category) {
    case 'Road Damage': return <ShieldAlert className={className} />;
    case 'Water Leakage': return <Droplets className={className} />;
    case 'Garbage': return <Trash2 className={className} />;
    case 'Streetlight': return <Lightbulb className={className} />;
    default: return <MapPin className={className} />;
  }
};

export default function AdminMap() {
  const { data: issues = [] } = useQuery({
    queryKey: ['issues'],
    queryFn: fetchIssues,
  });

  const [viewState, setViewState] = useState({
    longitude: -122.4194,
    latitude: 37.7749,
    zoom: 12
  });

  const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

  if (!mapboxToken || mapboxToken === 'YOUR_MAPBOX_TOKEN') {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full bg-zinc-950 text-white p-6 text-center">
        <MapPin size={48} className="text-[#6C63FF] mb-4" />
        <h2 className="text-xl font-bold mb-2">Mapbox Token Required</h2>
        <p className="text-zinc-400 max-w-sm text-sm">
          Please add <code className="bg-zinc-800 px-1 py-0.5 rounded text-zinc-200">VITE_MAPBOX_ACCESS_TOKEN</code> to your environment variables to view the map.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] flex">
      {/* Map Area */}
      <div className="flex-1 relative">
        <Map
          {...viewState}
          onMove={evt => setViewState(evt.viewState)}
          mapStyle="mapbox://styles/mapbox/dark-v11"
          mapboxAccessToken={mapboxToken}
        >
          {issues.map((issue) => (
            <Marker 
              key={issue.id}
              longitude={issue.location.lng} 
              latitude={issue.location.lat}
              anchor="bottom"
            >
              <div className="cursor-pointer group flex flex-col items-center">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-xl border-2 backdrop-blur-md transition-transform group-hover:scale-125 ${getCategoryColor(issue.category)}`}>
                  <CategoryIcon category={issue.category} className="w-4 h-4" />
                </div>
                <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-white/80 mt-[-2px]"></div>
              </div>
            </Marker>
          ))}
        </Map>

        {/* Map Controls */}
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          <button className="w-10 h-10 bg-zinc-900/90 backdrop-blur-md border border-white/10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 transition-colors shadow-lg">
            <Filter size={18} />
          </button>
          <button className="w-10 h-10 bg-zinc-900/90 backdrop-blur-md border border-white/10 rounded-xl flex items-center justify-center text-white hover:bg-white/10 transition-colors shadow-lg">
            <Layers size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
