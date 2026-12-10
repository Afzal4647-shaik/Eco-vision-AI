import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BarChart3,
  Bot,
  CalendarDays,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Settings,
  X,
  Zap,
} from "lucide-react";
import { api } from "../services/api.js";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/assistant", label: "AI Student Assistant", icon: Bot },
  { to: "/summarizer", label: "Notes Summarizer", icon: FileText },
  { to: "/quiz", label: "Quiz Generator", icon: HelpCircle },
  { to: "/planner", label: "Study Planner", icon: CalendarDays },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/about", label: "About Project", icon: GraduationCap },
  { to: "/settings", label: "Settings", icon: Settings },
];

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-500 text-white shadow-card">
          <GraduationCap className="h-6 w-6" />
        </span>
        <div className="leading-tight">
          <p className="text-[15px] font-bold text-white">Student Assistant</p>
          <p className="text-[11px] font-medium text-forest-300">AI-Powered &middot; v1.0</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-forest-500 text-white shadow-card"
                  : "text-forest-100 hover:bg-forest-800 hover:text-white"
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-forest-800 px-4 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-600 text-xs font-bold text-forest-50">
            AT
          </span>
          <div className="leading-tight">
            <p className="text-xs font-semibold text-white">Abhishek Trivedi</p>
            <p className="text-[10px] text-forest-300">Team Code Raiders</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [status, setStatus] = useState(null);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api
      .health()
      .then(setStatus)
      .catch(() =>
        setStatus({ ai: { provider: "offline", configured: false }, db: { mode: "unknown" }, offline: true })
      );
  }, []);

  const current = NAV.find((n) => n.to === location.pathname) || NAV[0];
  const CurrentIcon = current.icon;

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-forest-900 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-forest-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            className="absolute inset-y-0 left-0 w-72 bg-forest-900 shadow-2xl"
          >
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 rounded-lg p-1.5 text-forest-200 hover:bg-forest-800"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </motion.aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-forest-100 bg-white/85 px-4 py-3 backdrop-blur sm:px-6">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-forest-800 hover:bg-forest-50 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <CurrentIcon className="h-5 w-5 text-forest-600" />
          <h2 className="flex-1 truncate text-sm font-semibold text-forest-950">{current.label}</h2>
          <div className="flex items-center gap-2">
            {status && !status.offline && (
              <>
                <span
                  className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                    status.ai?.configured ? "bg-forest-100 text-forest-800" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  {status.ai?.configured ? "AI connected" : "AI offline mode"}
                </span>
                <span
                  className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
                    status.db?.mode === "mongodb" ? "bg-forest-100 text-forest-800" : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {status.db?.mode === "mongodb" ? "MongoDB" : "Local store"}
                </span>
              </>
            )}
            {status?.offline && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                Backend offline
              </span>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-forest-100 px-6 py-4 text-center text-xs text-slate-400">
          AI-Powered Student Assistant &middot; Team Code Raiders &middot; ACET, Kamakshipura &middot; 2026-27
        </footer>
      </div>
    </div>
  );
}
