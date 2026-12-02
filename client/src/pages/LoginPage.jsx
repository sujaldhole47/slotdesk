import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Lock,
  Loader2,
  Mail,
  Scissors,
  Sparkles,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const SHOW_DEMO_LOGIN = import.meta.env.VITE_ENABLE_DEMO_LOGIN === "true";

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Authentication failed. Please check your details.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const DEMO_CUSTOMER = {
    email: import.meta.env.VITE_DEMO_CUSTOMER_EMAIL || "",
    password: import.meta.env.VITE_DEMO_CUSTOMER_PASSWORD || "",
  };

  const DEMO_ADMIN = {
    email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || "",
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || "",
  };

  const toggleMode = () => {
    setIsRegister((prev) => !prev);
    setError("");
  };

  const fillDemoCredentials = (role) => {
    const creds = role === "admin" ? DEMO_ADMIN : DEMO_CUSTOMER;
    if (!creds.email || !creds.password) {
      setError(
        `Set VITE_DEMO_${role.toUpperCase()}_EMAIL and VITE_DEMO_${role.toUpperCase()}_PASSWORD in client/.env to enable one-click ${role} demo.`,
      );
      return;
    }
    setError("");
    setEmail(creds.email);
    setPassword(creds.password);
  };

  return (
    <div className="relative flex min-h-[calc(100vh-65px)] items-center justify-center overflow-hidden px-4 py-12">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/15 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="relative w-full max-w-md rounded-3xl border border-slate-800/90 bg-slate-900/75 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8"
      >
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <Scissors className="h-6 w-6" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
            <Sparkles className="h-3 w-3" /> SlotDesk Access
          </span>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
            {isRegister ? "Create Your Account" : "Welcome Back"}
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            {isRegister
              ? "Sign up to book appointments and manage your schedule."
              : "Sign in to view slots, book sessions, or manage bookings."}
          </p>
        </div>

        {/* Mode Toggle Tabs */}
        <div className="relative mb-6 grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          <button
            type="button"
            onClick={() => isRegister && toggleMode()}
            className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition ${
              !isRegister ? "text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {!isRegister && (
              <motion.span
                layoutId="authTabPill"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-lg bg-indigo-600 shadow-sm"
              />
            )}
            Sign In
          </button>

          <button
            type="button"
            onClick={() => !isRegister && toggleMode()}
            className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition ${
              isRegister ? "text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {isRegister && (
              <motion.span
                layoutId="authTabPill"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-lg bg-indigo-600 shadow-sm"
              />
            )}
            Register
          </button>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence initial={false}>
            {isRegister && (
              <motion.div
                key="name-field"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={isRegister}
                    className="w-full rounded-xl border border-slate-700/90 bg-slate-950/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700/90 bg-slate-950/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
              />
            </div>
          </div>

          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-xl border border-slate-700/90 bg-slate-950/90 py-2.5 pr-3.5 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
            />
          </div>
          {SHOW_DEMO_LOGIN && (
  <div className="border-t border-slate-800 pt-4">
    <p className="mb-2.5 text-center text-[11px] font-medium uppercase tracking-wider text-slate-500">
      Quick Demo Fill
    </p>
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => fillDemoCredentials('customer')}
        className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
      >
        Customer Demo
      </button>
      <button
        type="button"
        onClick={() => fillDemoCredentials('admin')}
        className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
      >
        Admin Demo
      </button>
    </div>
  </div>
)}

          <motion.button
            type="submit"
            disabled={submitting}
            whileHover={{ scale: submitting ? 1 : 1.015 }}
            whileTap={{ scale: submitting ? 1 : 0.985 }}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isRegister ? "Creating Account..." : "Signing In..."}
              </>
            ) : (
              <>
                {isRegister ? "Create Account" : "Sign In"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </motion.button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          {isRegister
            ? "Already have an account?"
            : "Don't have an account yet?"}{" "}
          <button
            type="button"
            onClick={toggleMode}
            className="font-semibold text-indigo-400 transition hover:text-indigo-300"
          >
            {isRegister ? "Sign in here" : "Register now"}
          </button>
        </p>
      </motion.div>
    </div>
  );
}
