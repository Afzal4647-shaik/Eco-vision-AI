import { useEffect, useState } from "react";
import { Activity, BarChart3, BookOpenCheck, PieChart, RefreshCcw, Trophy } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart as RePieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../services/api.js";
import { Card, EmptyState, FadeIn, PageHeader, Spinner } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

const PIE_COLORS = ["#1d7e53", "#2a9d68", "#4fbb87", "#86d3aa", "#b9e6ca", "#dcf3e3"];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    api
      .analytics()
      .then(setData)
      .catch((e) => toast(e.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  if (loading) return <Spinner label="Crunching your study data..." />;
  if (!data) {
    return <EmptyState icon={BarChart3} title="Analytics unavailable" hint="Start the backend and refresh this page." />;
  }

  const { weekly, quiz_scores, subject_breakdown, planner, demo } = data;
  const plannerData = [
    { name: "Pending", value: planner.pending },
    { name: "In progress", value: planner.in_progress },
    { name: "Completed", value: planner.completed },
  ];

  return (
    <div>
      <PageHeader
        icon={BarChart3}
        title="Analytics"
        subtitle="Charts built from your real usage data"
      >
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 px-3 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-50"
        >
          <RefreshCcw className="h-4 w-4" /> Refresh
        </button>
      </PageHeader>

      {demo && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
          <Activity className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Sample data shown below</strong> so you can see the layout before using the app. These are not
            your real results - once you chat, summarize, quiz and plan, the charts switch to your actual data.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <FadeIn>
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <Activity className="h-4 w-4 text-forest-600" /> Weekly activity
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weekly} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dcf3e3" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" name="Actions" stroke="#2a9d68" strokeWidth={2.5} dot={{ r: 4, fill: "#2a9d68" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeIn>

        <FadeIn delay={0.05}>
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <Trophy className="h-4 w-4 text-forest-600" /> Quiz performance
            </h3>
            {quiz_scores.length === 0 ? (
              <EmptyState icon={Trophy} title="No attempts yet" hint="Complete a quiz to see your performance here." />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={quiz_scores} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dcf3e3" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                    <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Line type="monotone" dataKey="percentage" name="Score %" stroke="#1d7e53" strokeWidth={2.5} dot={{ r: 4, fill: "#1d7e53" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </FadeIn>

        <FadeIn delay={0.1}>
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <BookOpenCheck className="h-4 w-4 text-forest-600" /> Study focus areas
            </h3>
            {subject_breakdown.length === 0 ? (
              <EmptyState icon={BookOpenCheck} title="Nothing tracked yet" hint="Summarize notes or generate quizzes to build this chart." />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie data={subject_breakdown} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {subject_breakdown.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                    <Tooltip />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </FadeIn>

        <FadeIn delay={0.15}>
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <PieChart className="h-4 w-4 text-forest-600" /> Planner status
            </h3>
            {plannerData.every((d) => d.value === 0) ? (
              <EmptyState icon={PieChart} title="No tasks yet" hint="Add planner tasks to see their status here." />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={plannerData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dcf3e3" vertical={false} />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} fill="#64748b" />
                    <Tooltip cursor={{ fill: "rgba(42,157,104,0.06)" }} />
                    <Bar dataKey="value" name="Tasks" fill="#2a9d68" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}
