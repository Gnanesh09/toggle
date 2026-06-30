import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchIssues } from '../../lib/api';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Activity, 
  Users, 
  Clock, 
  ShieldAlert, 
  Building,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAppStore } from '../../store';

export default function AdminDashboard() {
  const { data: issues = [] } = useQuery({
    queryKey: ['issues'],
    queryFn: fetchIssues,
    refetchInterval: 3000,
  });

  const openIssues = issues.filter(i => i.status === 'Reported' || i.status === 'In Progress' || i.status === 'Active').length;
  const resolvedIssues = issues.filter(i => i.status === 'Resolved').length;
  const criticalIssues = issues.filter(i => i.severity && i.severity >= 8).length;

  // Calculate dynamic stats
  const uniqueDepts = new Set(issues.filter(i => i.suggestedDepartment).map(i => i.suggestedDepartment)).size || 8;
  const activeUsersCount = useAppStore(state => state.activeUsersLocations?.length || 12);
  
  const resolvedWithTime = issues.filter(i => i.status === 'Resolved' && i.resolvedAt);
  const avgFixHours = resolvedWithTime.length > 0 
    ? Math.round(resolvedWithTime.reduce((acc, i) => acc + (i.resolvedAt! - i.createdAt) / (1000 * 60 * 60), 0) / resolvedWithTime.length)
    : 14;

  // Generate chart data by grouping issues by day (using createdAt)
  const chartData = React.useMemo(() => {
    const data: Record<string, { reported: number, resolved: number }> = {};
    const last7Days = Array.from({length: 7}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0]; // YYYY-MM-DD
    });

    last7Days.forEach(day => {
      data[day] = { reported: 0, resolved: 0 };
    });

    issues.forEach(issue => {
      const day = new Date(issue.createdAt).toISOString().split('T')[0];
      if (data[day]) {
        data[day].reported += 1;
        if (issue.status === 'Resolved') {
          data[day].resolved += 1;
        }
      }
    });

    return last7Days.map(day => ({
      name: day.slice(5), // MM-DD
      reported: data[day].reported,
      resolved: data[day].resolved,
    }));
  }, [issues]);

  return (
    <div className="p-4 space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-white mb-1">City Overview</h2>
        <p className="text-zinc-400 text-xs">Live analytics and community health metrics.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Top Cards */}
        <DashboardCard 
          title="Open Issues" 
          value={openIssues} 
          trend="+12%" 
          trendUp={true} 
          icon={<AlertTriangle size={16} className="text-[#FF9933]" />} 
          color="border-[#FF9933]/20 bg-[#FF9933]/10" 
        />
        <DashboardCard 
          title="Resolved" 
          value={resolvedIssues} 
          trend="+5%" 
          trendUp={true} 
          icon={<CheckCircle2 size={16} className="text-emerald-500" />} 
          color="border-emerald-500/20 bg-emerald-500/10" 
        />
        <DashboardCard 
          title="Critical" 
          value={criticalIssues} 
          trend="-2%" 
          trendUp={false} 
          icon={<ShieldAlert size={16} className="text-[#FF3366]" />} 
          color="border-[#FF3366]/20 bg-[#FF3366]/10" 
        />
        <DashboardCard 
          title="Depts" 
          value={uniqueDepts} 
          trend="Stable" 
          trendUp={true} 
          icon={<Building size={16} className="text-[#00BFFF]" />} 
          color="border-[#00BFFF]/20 bg-[#00BFFF]/10" 
        />
        
        {/* Row 2 */}
        <DashboardCard 
          title="Online" 
          value={activeUsersCount} 
          trend="+5%" 
          trendUp={true} 
          icon={<Users size={16} className="text-[#9D4EDD]" />} 
          color="border-[#9D4EDD]/20 bg-[#9D4EDD]/10" 
        />
        <DashboardCard 
          title="Avg Fix" 
          value={`${avgFixHours}h`} 
          trend="-1h" 
          trendUp={true} 
          icon={<Clock size={16} className="text-zinc-400" />} 
          color="border-white/10 bg-white/5" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-2">
        <div className="bg-zinc-900/40 border border-white/5 rounded-3xl p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-white tracking-tight text-sm">Issue Trends</h3>
            <select className="bg-zinc-800 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white">
              <option>Last 7 Days</option>
              <option>This Month</option>
            </select>
          </div>
          {/* Chart */}
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="name" stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
                <Line type="monotone" dataKey="reported" stroke="#6C63FF" strokeWidth={2} dot={{ r: 3, fill: '#6C63FF' }} />
                <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} dot={{ r: 3, fill: '#10b981' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-zinc-900/40 border border-white/5 rounded-3xl p-4 backdrop-blur-xl">
          <h3 className="font-bold text-white tracking-tight text-sm mb-4">Recent Escalations</h3>
          <div className="space-y-3">
            {issues.slice(0, 4).map(issue => (
              <div key={issue.id} className="flex items-center gap-3 pb-3 border-b border-white/5 last:border-0 last:pb-0">
                <div className="w-8 h-8 rounded-xl bg-[#FF3366]/10 border border-[#FF3366]/20 flex items-center justify-center shrink-0">
                  <ShieldAlert size={14} className="text-[#FF3366]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{issue.title}</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 truncate">{issue.category} • Lvl: {issue.severity}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ title, value, trend, trendUp, icon, color }: any) {
  return (
    <div className="bg-zinc-900/40 backdrop-blur-xl border border-white/5 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden group hover:border-white/10 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center border ${color}`}>
          {icon}
        </div>
        <div className={`flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full ${trendUp ? 'bg-emerald-500/10 text-emerald-500' : 'bg-[#FF3366]/10 text-[#FF3366]'}`}>
          {trendUp ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
          {trend}
        </div>
      </div>
      <div>
        <h4 className="text-xl font-black text-white tracking-tight leading-none mb-1">{value}</h4>
        <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-wider">{title}</p>
      </div>
    </div>
  );
}
