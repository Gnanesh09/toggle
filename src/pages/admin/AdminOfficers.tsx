import React from 'react';
import { Users, Filter, Search, MoreVertical, ShieldAlert } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function AdminOfficers() {
  const officers = [
    { id: 1, name: 'Sarah Jenkins', dept: 'Water Supply', ward: 'Ward 4', active: 5, resolved: 142, rating: 4.8 },
    { id: 2, name: 'Michael Chen', dept: 'Road Maintenance', ward: 'Ward 2', active: 12, resolved: 89, rating: 4.5 },
    { id: 3, name: 'David Kumar', dept: 'Electricity', ward: 'Ward 1', active: 3, resolved: 215, rating: 4.9 },
    { id: 4, name: 'Emma Wilson', dept: 'Waste Management', ward: 'Ward 3', active: 8, resolved: 310, rating: 4.2 },
    { id: 5, name: 'James Rodriguez', dept: 'Public Safety', ward: 'Ward 5', active: 2, resolved: 56, rating: 4.7 },
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white mb-2">Officers</h2>
          <p className="text-zinc-400">Manage field officers and assign tasks.</p>
        </div>
        <button className="bg-[#6C63FF] hover:bg-[#5A52D5] text-white font-bold py-2.5 px-5 rounded-xl transition-colors text-sm">
          Add Officer
        </button>
      </div>

      <div className="bg-zinc-900/40 backdrop-blur-xl border border-white/5 rounded-3xl overflow-hidden">
        <div className="p-4 border-b border-white/5 flex items-center justify-between gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={16} />
            <input 
              type="text" 
              placeholder="Search officers..." 
              className="w-full bg-zinc-900/50 border border-white/10 rounded-xl h-10 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#6C63FF]/50"
            />
          </div>
          <button className="h-10 px-4 bg-zinc-800 border border-white/10 rounded-xl text-white text-sm flex items-center gap-2 hover:bg-zinc-700">
            <Filter size={16} /> Filter
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-400">
            <thead className="text-xs uppercase bg-black/20 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-bold tracking-wider">Officer</th>
                <th className="px-6 py-4 font-bold tracking-wider">Department</th>
                <th className="px-6 py-4 font-bold tracking-wider">Ward</th>
                <th className="px-6 py-4 font-bold tracking-wider">Active</th>
                <th className="px-6 py-4 font-bold tracking-wider">Resolved</th>
                <th className="px-6 py-4 font-bold tracking-wider">Rating</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {officers.map(officer => (
                <tr key={officer.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={`https://i.pravatar.cc/150?u=${officer.id}`} />
                        <AvatarFallback>{officer.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="font-bold text-white">{officer.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-md text-xs border border-white/5">
                      {officer.dept}
                    </span>
                  </td>
                  <td className="px-6 py-4">{officer.ward}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${officer.active > 10 ? 'bg-[#FF3366]/20 text-[#FF3366]' : 'text-zinc-300'}`}>
                      {officer.active}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium text-white">{officer.resolved}</td>
                  <td className="px-6 py-4">
                    <span className="text-[#FFFC00] font-bold">{officer.rating}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-zinc-500 hover:text-white transition-colors">
                      <MoreVertical size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
