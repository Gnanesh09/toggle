import React from 'react';
import { Outlet, Link, useLocation } from 'react-router';
import { LayoutDashboard, Map, ListTodo, Users, Building, Bell, Search, LogOut, ShieldAlert, Menu, BrainCircuit } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAppStore } from '../../store';
import { toast } from 'sonner';

export default function AdminLayout() {
  const location = useLocation();
  const setUser = useAppStore(state => state.setUser);
  
  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Map', path: '/admin/map', icon: Map },
    { name: 'Issues', path: '/admin/issues', icon: ListTodo },
    { name: 'AI Engine', path: '/admin/ai-engine', icon: BrainCircuit },
    { name: 'Officers', path: '/admin/officers', icon: Users },
  ];

  const handleLogout = () => {
    setUser(null);
    toast.success('Logged out successfully');
  };

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] w-full bg-zinc-950 text-white font-sans overflow-hidden">
      {/* Top Header - Mobile Only */}
      <header className="md:hidden h-[60px] flex items-center justify-between px-4 bg-zinc-900/80 backdrop-blur-md border-b border-white/5 z-10 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#6C63FF] rounded-lg flex items-center justify-center shadow-lg">
            <ShieldAlert size={16} className="text-white" />
          </div>
          <h1 className="font-bold tracking-tight text-sm">Cmd Center</h1>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Live</span>
          </div>
          <button onClick={handleLogout} className="w-8 h-8 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center relative hover:bg-white/5 transition-colors">
            <LogOut size={14} className="text-[#FF3366]" />
          </button>
        </div>
      </header>

      {/* Sidebar - Desktop Only */}
      <aside className="hidden md:flex flex-col w-64 h-full bg-zinc-900 border-r border-white/5 shrink-0 z-20">
        <div className="h-[60px] flex items-center justify-between px-6 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#6C63FF] rounded-lg flex items-center justify-center shadow-lg">
              <ShieldAlert size={16} className="text-white" />
            </div>
            <h1 className="font-bold tracking-tight text-base">Cmd Center</h1>
          </div>
        </div>
        
        <div className="px-6 py-4">
          <div className="flex items-center gap-2 px-3 py-1.5 w-fit rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-6">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[11px] font-bold text-emerald-500 uppercase tracking-widest">Live System</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-zinc-800 text-white' 
                    : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-white'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'text-[#6C63FF]' : ''} />
                <span className="font-semibold text-sm">{item.name}</span>
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-white/5">
          <button onClick={handleLogout} className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-zinc-800 border border-white/10 hover:bg-zinc-700 transition-colors text-white font-semibold text-sm">
            <LogOut size={16} className="text-[#FF3366]" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-[60px] md:pb-0 relative">
        <Outlet />
      </main>

      {/* Mobile Bottom Admin Nav - Mobile Only */}
      <div className="md:hidden absolute bottom-0 w-full z-40 bg-zinc-900/95 backdrop-blur-xl border-t border-white/5 pb-safe">
        <nav className="h-[60px] px-2 flex items-center justify-around">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center justify-center w-14 h-12 transition-all ${
                  isActive 
                    ? 'text-[#6C63FF]' 
                    : 'text-zinc-500 hover:text-white'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'mb-0.5' : 'mb-0.5'} />
                <span className="text-[9px] font-bold tracking-wider">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
