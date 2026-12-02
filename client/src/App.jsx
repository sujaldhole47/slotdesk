import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, NavLink, Link } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { Calendar, LayoutDashboard, LogOut, Scissors, User } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import ProfileModal from './components/ProfileModal';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ServicePage from './pages/ServicePage';
import MyBookingPage from './pages/MyBookingPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function Navbar() {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
      isActive
        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <Scissors className="h-4 w-4" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">SlotDesk</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <NavLink to="/" end className={navLinkClass}>
              Services
            </NavLink>

            {user && (
              <NavLink to="/my-bookings" className={navLinkClass}>
                <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                My Bookings
              </NavLink>
            )}

            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                <LayoutDashboard className="h-3.5 w-3.5 text-amber-400" />
                Admin
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  title="Edit profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
                >
                  <User className="h-3.5 w-3.5 text-indigo-400" />
                  <span>{user.name}</span>
                  {user.role === 'admin' && (
                    <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                      Admin
                    </span>
                  )}
                </button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </motion.button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <div className="min-h-screen bg-slate-950 text-slate-100">
              <Navbar />
              <main>
                <Routes>
                  <Route path="/" element={<ServicePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/my-bookings"
                    element={
                      <ProtectedRoute>
                        <MyBookingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <AdminDashboardPage />
                      </AdminRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}