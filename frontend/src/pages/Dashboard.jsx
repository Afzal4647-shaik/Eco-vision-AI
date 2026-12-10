import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  BrainCircuit,
  CalendarCheck2,
  CheckCircle2,
  FileText,
  FlaskConical,
  Info,
  MessageSquareText,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../services/api.js";
import { FadeIn, PageHeader, Spinner, Card } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

const ACTIVITY_ICONS = {
  chat: { icon: MessageSquareText, cls: "bg-sky-100 text-sky-600" },
  note: { icon: FileText, cls: "bg-forest-100 text-forest-700" },
  quiz: { icon: FlaskConical, cls: "bg-violet-100 text-violet-600" },
  quiz_attempt: { icon: Trophy, cls: "bg-amber-100 text-amber-600" },
  planner: { icon: CalendarCheck2, cls: "bg-rose-100 text-rose-600" },
};

function StatCard({ icon: Icon, tint, label, value, sub, delay }) {
  return (
    <FadeIn delay={delay}>
      <Card className="transition hover:shadow-card-hover">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
            <p className="mt-1.5 text-3xl font-bold text-forest-900">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{sub}</p>
          </div>
          <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tint}`}>
            <Icon className="h-5 w-5" />
          </span>
        </div>
      </Card>
    </FadeIn>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const toast = useToast();
  const navigate = useNavigate();

  const load = () => {
    setError(null);
    api
      .dashboard()
      .then(setData)
      .catch((e) => setError(e.message));
  };

  useEffect(load, []);

  if (error) {
    return (
      <Card className="flex flex-col items-center gap-3 py-14 text-center">
        <BrainCircuit className="h-10 w-10 text-red-300" />
        <p className="font-semibold text-red-600">Backend not reachable</p>
        <p className="max-w-sm text-sm text-slate-500">{error}</p>
        <button onClick={load} className="rounded-xl bg-forest-600 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-700">
          Retry
        </button>
      </Card>
    );
  }
  if (!data) return <Spinner label="Loading dashboard..." />;

  const { stats, weekly, recent, planner, demo } = data;
  const completion = stats.tasks_total ? Math.round((stats.tasks_completed / stats.tasks_total) * 100) : 0;

  return (
    <div>
      <PageHeader icon={Sparkles} title="Dashboard" subtitle="Your study activity at a glance" />

      {demo && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Sample data shown below.</strong> These are clearly-labelled demo values so the page looks
            complete on first run. Start chatting, summarizing, quizzing and planning &mdash; the dashboard will
            switch to your real activity automatically.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={MessageSquareText}
          tint="bg-sky-100 text-sky-600"
          label="Assistant chats"
          value={stats.chats}
          sub="Questions asked to the AI assistant"
          delay={0}
        />
        <StatCard
          icon={FileText}
          tint="bg-forest-100 text-forest-700"
          label="Notes summarized"
          value={stats.notes}
          sub="Documents processed by AI"
          delay={0.05}
        />
        <StatCard
          icon={FlaskConical}
          tint="bg-violet-100 text-violet-600"
          label="Quizzes generated"
          value={stats.quizzes}
          sub={`${stats.quiz_attempts} completed`}
          delay={0.1}
        />
        <StatCard
          icon={CalendarCheck2}
          tint="bg-rose-100 text-rose-600"
          label="Planner progress"
          value={`${completion}%`}
          sub={`${stats.tasks_completed}/${stats.tasks_total} tasks done`}
          delay={0.15}
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <FadeIn delay={0.2} className="lg:col-span-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-forest-600" />
                <h3 className="font-semibold text-forest-950">Weekly activity</h3>
              </div>
              <span className="text-xs text-slate-400">Actions per day (last 7 days)</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dcf3e3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                  <Tooltip cursor={{ fill: "rgba(42,157,104,0.06)" }} />
                  <Bar dataKey="value" name="Actions" fill="#2a9d68" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeIn>

        <FadeIn delay={0.25}>
          <Card>
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-forest-600" />
              <h3 className="font-semibold text-forest-950">Recent activity</h3>
            </div>
            <ul className="space-y-2.5">
              {recent.length === 0 && <li className="text-sm text-slate-400">No activity yet.</li>}
              {recent.map((item, i) => {
                const meta = ACTIVITY_ICONS[item.type] || ACTIVITY_ICONS.chat;
                const Icon = meta.icon;
                const time = item.timestamp ? new Date(item.timestamp).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
                return (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${meta.cls}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-slate-700">{item.title}</p>
                      <p className="text-[11px] text-slate-400">{time}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </FadeIn>
      </div>

      <FadeIn delay={0.3}>
        <Card className="mt-5">
          <h3 className="mb-4 font-semibold text-forest-950">Quick actions</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { to: "/assistant", icon: Bot, label: "Ask the Assistant", hint: "Academic Q&A chat" },
              { to: "/summarizer", icon: FileText, label: "Summarize Notes", hint: "TXT / PDF upload" },
              { to: "/quiz", icon: FlaskConical, label: "Generate Quiz", hint: "Auto MCQ practice" },
              { to: "/planner", icon: CalendarCheck2, label: "Plan Study Time", hint: "Tasks & deadlines" },
            ].map(({ to, icon: Icon, label, hint }) => (
              <button
                key={to}
                onClick={() => navigate(to)}
                className="group flex items-center gap-3 rounded-xl border border-forest-100 bg-forest-50/50 p-3.5 text-left transition hover:border-forest-300 hover:bg-forest-50"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-600 text-white transition group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-forest-900">{label}</span>
                  <span className="block text-xs text-slate-500">{hint}</span>
                </span>
              </button>
            ))}
          </div>
        </Card>
      </FadeIn>
    </div>
  );
}
