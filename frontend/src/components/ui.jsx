import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export function Spinner({ label = "Loading...", className = "" }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-12 text-forest-700 ${className}`}>
      <Loader2 className="h-8 w-8 animate-spin" />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

export function PageHeader({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-600 text-white shadow-card">
          <Icon className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-forest-950 sm:text-2xl">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export function Card({ className = "", children, ...props }) {
  return (
    <div className={`rounded-2xl bg-white p-5 shadow-card ${className}`} {...props}>
      {children}
    </div>
  );
}

export function AiModeBadge({ mode }) {
  const map = {
    gemini: { label: "Gemini AI", cls: "bg-forest-100 text-forest-800" },
    openai: { label: "AI (OpenAI-compatible)", cls: "bg-forest-100 text-forest-800" },
    offline: { label: "Offline engine", cls: "bg-amber-100 text-amber-800" },
  };
  const s = map[mode] || map.offline;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, hint, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest-100 bg-forest-50/40 px-6 py-10 text-center">
      {Icon && <Icon className="h-10 w-10 text-forest-300" />}
      <p className="font-semibold text-forest-900">{title}</p>
      {hint && <p className="max-w-md text-sm text-slate-500">{hint}</p>}
      {children}
    </div>
  );
}

export function FadeIn({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
