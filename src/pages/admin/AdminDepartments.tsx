import React from 'react';
import { Building, Users, Clock, AlertTriangle, TrendingUp, Filter } from 'lucide-react';

export default function AdminDepartments() {
  const departments = [
    { id: 1, name: 'Road Maintenance', active: 24, completed: 156, avgTime: '48h', score: 85 },
    { id: 2, name: 'Water Supply', active: 18, completed: 89, avgTime: '24h', score: 92 },
    { id: 3, name: 'Electricity', active: 12, completed: 210, avgTime: '12h', score: 95 },
    { id: 4, name: 'Waste Management', active: 35, completed: 420, avgTime: '8h', score: 78 },
    { id: 5, name: 'Public Safety', active: 5, completed: 45, avgTime: '2h', score: 98 },
  ];

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white mb-2">Departments</h2>
          <p className="text-zinc-400">Manage and monitor municipal department performance.</p>
        </div>
        <button className="bg-[#6C63FF] hover:bg-[#5A52D5] text-white font-bold py-2.5 px-5 rounded-xl transition-colors text-sm">
          Add Department
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {departments.map(dept => (
          <div key={dept.id} className="bg-zinc-900/40 backdrop-blur-xl border border-white/5 rounded-3xl p-6 hover:border-white/10 transition-colors">
            <div className="w-12 h-12 rounded-2xl bg-[#00BFFF]/10 border border-[#00BFFF]/20 flex items-center justify-center mb-4">
              <Building size={20} className="text-[#00BFFF]" />
            </div>
            <h3 className="font-bold text-white mb-4">{dept.name}</h3>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Active Issues</span>
                <span className="text-sm font-bold text-white">{dept.active}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Resolved</span>
                <span className="text-sm font-bold text-white">{dept.completed}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500">Avg Time</span>
                <span className="text-sm font-bold text-white">{dept.avgTime}</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-white/5">
                <span className="text-xs text-zinc-500">Score</span>
                <span className={`text-sm font-bold ${dept.score >= 90 ? 'text-emerald-500' : dept.score >= 80 ? 'text-[#FFFC00]' : 'text-[#FF3366]'}`}>
                  {dept.score}/100
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
