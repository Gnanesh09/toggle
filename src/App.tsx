import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router';
import { Map, Home, PlusCircle, Activity, User } from 'lucide-react';
import MapView from './pages/MapView';
import FeedView from './pages/FeedView';
import ReportView from './pages/ReportView';
import ProfileView from './pages/ProfileView';
import ActivityView from './pages/ActivityView';
import IssueDetailView from './pages/IssueDetailView';
import CommunityView from './pages/CommunityView';
import LoginView from './pages/LoginView';
import { useAppStore } from './store';
import { useRealtimeLocation } from './lib/useRealtimeLocation';

function RealtimeLocationHandler() {
  useRealtimeLocation();
  return null;
}

// Admin Pages
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminMap from './pages/admin/AdminMap';
import AdminIssues from './pages/admin/AdminIssues';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminOfficers from './pages/admin/AdminOfficers';
import AdminAIEngine from './pages/admin/AdminAIEngine';

function MobileContainer({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  if (isAdmin) {
    return <div className="w-full min-h-screen bg-[#0A0A0B] flex flex-col">{children}</div>;
  }

  return (
    <div className="w-full max-w-[500px] min-h-screen bg-[#0A0A0B] relative shadow-2xl border-x border-white/5 flex flex-col mx-auto">
      {children}
    </div>
  );
}

function MainLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  const isLogin = location.pathname === '/';
  
  return (
    <MobileContainer>
      <div className={`flex-1 flex flex-col relative w-full ${!isLogin && !isAdmin ? 'pb-[80px]' : ''}`}>
        {children}
      </div>
      {!isLogin && !isAdmin && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[500px] z-40 bg-black/90 backdrop-blur-md border-t border-zinc-800 pb-safe">
          <nav className="h-[60px] px-6 flex items-center justify-between">
            <Link to="/home" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${location.pathname === '/home' ? 'text-white' : 'text-zinc-500'}`}>
              <Home size={26} strokeWidth={location.pathname === '/home' ? 2.5 : 2} fill={location.pathname === '/home' ? 'currentColor' : 'none'} />
            </Link>
            <Link to="/app" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${location.pathname === '/app' ? 'text-white' : 'text-zinc-500'}`}>
              <Map size={26} strokeWidth={location.pathname === '/app' ? 2.5 : 2} />
            </Link>
            
            <Link 
              to="/report" 
              className="w-12 h-12 flex items-center justify-center text-white transition-transform active:scale-95"
            >
              <div className="w-10 h-10 border-2 border-white rounded-xl flex items-center justify-center">
                <PlusCircle size={22} strokeWidth={2.5} className="text-white border-none" />
              </div>
            </Link>

            <Link to="/activity" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${location.pathname === '/activity' ? 'text-white' : 'text-zinc-500'}`}>
              <Activity size={26} strokeWidth={location.pathname === '/activity' ? 2.5 : 2} />
            </Link>
            <Link to="/profile" className={`flex flex-col items-center justify-center w-12 h-12 transition-colors ${location.pathname === '/profile' ? 'text-white' : 'text-zinc-500'}`}>
              <User size={26} strokeWidth={location.pathname === '/profile' ? 2.5 : 2} fill={location.pathname === '/profile' ? 'currentColor' : 'none'} />
            </Link>
          </nav>
        </div>
      )}
    </MobileContainer>
  );
}

function ProtectedRoute({ children, requireAdmin = false }: { children: React.ReactNode, requireAdmin?: boolean }) {
  const user = useAppStore(state => state.user);
  
  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/app" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <RealtimeLocationHandler />
      <MainLayout>
        <Routes>
          <Route path="/" element={<LoginView />} />
          
          {/* Public App Routes */}
          <Route path="/app" element={<ProtectedRoute><MapView /></ProtectedRoute>} />
          <Route path="/home" element={<ProtectedRoute><FeedView /></ProtectedRoute>} />
          <Route path="/report" element={<ProtectedRoute><ReportView /></ProtectedRoute>} />
          <Route path="/activity" element={<ProtectedRoute><ActivityView /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfileView /></ProtectedRoute>} />
          <Route path="/issue/:id" element={<ProtectedRoute><IssueDetailView /></ProtectedRoute>} />
          <Route path="/community/:id" element={<ProtectedRoute><CommunityView /></ProtectedRoute>} />

          {/* Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="map" element={<AdminMap />} />
            <Route path="issues" element={<AdminIssues />} />
            <Route path="ai-engine" element={<AdminAIEngine />} />
            <Route path="departments" element={<AdminDepartments />} />
            <Route path="officers" element={<AdminOfficers />} />
          </Route>
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}
