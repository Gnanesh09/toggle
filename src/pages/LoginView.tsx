import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { ShieldAlert, LogIn, UserPlus, MapPin, Heart, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../store';
import { loginUser, registerUser } from '../lib/api';
import { toast } from 'sonner';

export default function LoginView() {
  const navigate = useNavigate();
  const [showSplash, setShowSplash] = useState(true);
  const [isRegistering, setIsRegistering] = useState(false);
  const [userId, setUserId] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const setUser = useAppStore(state => state.setUser);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const handleLogin = async (role: 'community' | 'admin') => {
    if (role === 'admin') {
      setUser({
        id: 'admin-local',
        displayName: 'System Admin',
        email: 'admin@local',
        role: 'admin',
        contributionScore: 0,
        rank: 'Admin',
        issuesReported: 0,
        issuesVerified: 0
      });
      navigate('/admin');
      return;
    }

    if (!userId) {
      toast.error('Please enter a User ID');
      return;
    }
    setIsLoading(true);
    try {
      const user = await loginUser(userId, role);
      setUser(user);
      toast.success(`Welcome back, ${user.displayName}`);
      navigate('/app');
    } catch (err: any) {
      toast.error(err.message || 'Failed to login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!userId || !username) {
      toast.error('Please enter both User ID and Username');
      return;
    }
    setIsLoading(true);
    try {
      const user = await registerUser(userId, username, 'community');
      setUser(user);
      toast.success('Registration successful!');
      navigate('/app');
    } catch (err: any) {
      toast.error(err.message || 'Failed to register');
    } finally {
      setIsLoading(false);
    }
  };

  if (showSplash) {
    return (
      <div className="fixed inset-0 bg-[#00C853] flex flex-col items-center justify-center z-50 overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none" 
          style={{ backgroundImage: 'radial-gradient(circle, white 2px, transparent 2px)', backgroundSize: '40px 40px' }} 
        />
        <div className="relative flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
          <div className="w-24 h-24 rounded-[32px] bg-white flex items-center justify-center shadow-xl rotate-3">
            <ShieldCheck size={56} className="text-[#00C853]" strokeWidth={2.5} />
          </div>
          <h1 className="text-5xl font-black tracking-tight text-white">
            toggle
          </h1>
          <p className="text-white/90 font-bold tracking-widest uppercase text-sm">
            Be a Hero.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-between p-6 relative overflow-hidden font-sans">
      <div className="w-full flex-1 flex flex-col items-center pt-16 z-0">
        <div className="w-20 h-20 bg-[#00C853] rounded-[24px] flex items-center justify-center shadow-lg mb-6 rotate-[-5deg]">
          <ShieldCheck size={40} className="text-white" strokeWidth={2.5} />
        </div>
        <h2 className="text-3xl font-black text-zinc-900 text-center leading-tight">
          Help your<br/>neighborhood.
        </h2>
        <p className="text-zinc-500 mt-3 font-medium text-center text-sm">
          Report issues. Earn points. <br/>Level up your city.
        </p>
        
        <div className="flex gap-4 mt-8">
          <div className="bg-white p-3 rounded-2xl shadow-sm border border-zinc-100 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <MapPin size={16} className="text-blue-500" />
            </div>
            <span className="font-bold text-sm text-zinc-700">Map</span>
          </div>
          <div className="bg-white p-3 rounded-2xl shadow-sm border border-zinc-100 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
              <Heart size={16} className="text-red-500" />
            </div>
            <span className="font-bold text-sm text-zinc-700">Care</span>
          </div>
        </div>
      </div>

      <div className="w-full max-w-sm bg-white rounded-[32px] p-6 shadow-xl border border-zinc-100 z-10 animate-in slide-in-from-bottom-10 duration-500 mb-8">
        <div className="flex bg-zinc-100 rounded-2xl p-1 mb-6">
          <button 
            onClick={() => setIsRegistering(false)}
            className={`flex-1 py-3 rounded-[12px] text-sm font-bold transition-all ${!isRegistering ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}
          >
            Login
          </button>
          <button 
            onClick={() => setIsRegistering(true)}
            className={`flex-1 py-3 rounded-[12px] text-sm font-bold transition-all ${isRegistering ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-900'}`}
          >
            Register
          </button>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <label className="text-xs font-bold text-zinc-500 mb-2 block uppercase tracking-wider">User ID</label>
            <input 
              type="text" 
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="e.g. hero123"
              className="w-full bg-zinc-50 border-2 border-zinc-100 rounded-2xl px-4 py-3.5 text-zinc-900 font-bold focus:outline-none focus:border-[#00C853] focus:bg-white transition-all"
            />
          </div>

          {isRegistering && (
            <div className="animate-in fade-in slide-in-from-top-2">
              <label className="text-xs font-bold text-zinc-500 mb-2 block uppercase tracking-wider">Username</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Jane Doe"
                className="w-full bg-zinc-50 border-2 border-zinc-100 rounded-2xl px-4 py-3.5 text-zinc-900 font-bold focus:outline-none focus:border-[#00C853] focus:bg-white transition-all"
              />
            </div>
          )}
        </div>

        {isRegistering ? (
          <button 
            onClick={handleRegister}
            disabled={isLoading}
            className="w-full bg-[#00C853] text-white rounded-2xl py-4 font-bold text-lg hover:bg-[#00E676] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-[#00C853]/20"
          >
            {isLoading ? 'Processing...' : 'Create Account'}
            {!isLoading && <UserPlus size={20} strokeWidth={2.5} />}
          </button>
        ) : (
          <div className="space-y-3">
            <button 
              onClick={() => handleLogin('community')}
              disabled={isLoading}
              className="w-full bg-[#00C853] text-white rounded-2xl py-4 font-bold text-lg hover:bg-[#00E676] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-[#00C853]/20"
            >
              {isLoading ? 'Processing...' : 'Login'}
              {!isLoading && <LogIn size={20} strokeWidth={2.5} />}
            </button>
            <button 
              onClick={() => handleLogin('admin')}
              disabled={isLoading}
              className="w-full bg-zinc-100 text-zinc-600 rounded-2xl py-3 font-bold text-sm hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center"
            >
              Admin Access
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
