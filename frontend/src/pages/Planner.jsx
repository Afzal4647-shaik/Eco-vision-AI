import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleDot,
  ListTodo,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "../services/api.js";
import { Card, EmptyState, FadeIn, PageHeader } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

const PRIORITY_STYLES = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-sky-100 text-sky-700",
};
const STATUS_LABELS = { pending: "Pending", in_progress: "In progress", completed: "Completed" };

export default function Planner() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", subject: "", dueDate: "", priority: "medium" });
  const toast = useToast();

  const load = () =>
    api
      .listTasks()
      .then((d) => setTasks(d.tasks))
      .catch((e) => toast(e.message, "error"));

  useEffect(() => {
    load();
  }, []);

  const addTask = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast("Task title is required.", "error");
      return;
    }
    setBusy(true);
    try {
      await api.createTask(form);
      setForm({ title: "", subject: "", dueDate: "", priority: "medium" });
      toast("Task added to your planner.");
      load();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (task, status) => {
    try {
      await api.updateTask(task._id, { status });
      setTasks((t) => t.map((x) => (x._id === task._id ? { ...x, status } : x)));
      if (status === "completed") toast(`Completed: ${task.title}`);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async (task) => {
    try {
      await api.deleteTask(task._id);
      setTasks((t) => t.filter((x) => x._id !== task._id));
      toast("Task deleted.");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const stats = useMemo(() => {
    const completed = tasks.filter((t) => t.status === "completed").length;
    const pct = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
    return { completed, pct, total: tasks.length };
  }, [tasks]);

  const filtered = tasks.filter((t) => (filter === "all" ? true : t.status === filter));

  return (
    <div>
      <PageHeader icon={CalendarDays} title="Study Planner" subtitle="Organize tasks, deadlines and revision targets" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          {/* Add task */}
          <FadeIn>
            <Card>
              <h3 className="mb-3 flex items-center gap-2 font-semibold text-forest-950">
                <Plus className="h-4 w-4 text-forest-600" /> New task
              </h3>
              <form onSubmit={addTask} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Task title (e.g. Revise DBMS Unit 2)"
                    className="w-full rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200 sm:col-span-2"
                  />
                  <input
                    value={form.subject}
                    onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                    placeholder="Subject (e.g. DBMS)"
                    className="w-full rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
                  />
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className="w-full rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm text-slate-600 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Priority:</span>
                  {["low", "medium", "high"].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, priority: p }))}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        form.priority === p
                          ? "bg-forest-600 text-white"
                          : "border border-forest-200 text-forest-800 hover:bg-forest-50"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="submit"
                    disabled={busy}
                    className="ml-auto inline-flex items-center gap-2 rounded-xl bg-forest-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-700 disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Add task
                  </button>
                </div>
              </form>
            </Card>
          </FadeIn>

          {/* Task list */}
          <FadeIn delay={0.05}>
            <Card>
              <div className="mb-3 flex flex-wrap gap-2">
                {["all", "pending", "in_progress", "completed"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      filter === f
                        ? "bg-forest-600 text-white"
                        : "border border-forest-200 text-forest-800 hover:bg-forest-50"
                    }`}
                  >
                    {f === "all" ? "All" : STATUS_LABELS[f]}
                  </button>
                ))}
              </div>

              {filtered.length === 0 ? (
                <EmptyState icon={ListTodo} title="No tasks here" hint="Add a study task above to get started." />
              ) : (
                <ul className="space-y-2">
                  {filtered.map((task) => (
                    <li
                      key={task._id}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition ${
                        task.status === "completed" ? "border-forest-200 bg-forest-50/60" : "border-slate-200"
                      }`}
                    >
                      <button
                        onClick={() =>
                          setStatus(task, task.status === "completed" ? "pending" : "completed")
                        }
                        className={`shrink-0 rounded-full p-1 transition ${
                          task.status === "completed" ? "text-forest-600" : "text-slate-300 hover:text-forest-500"
                        }`}
                        aria-label={task.status === "completed" ? "Mark as pending" : "Mark as completed"}
                      >
                        {task.status === "completed" ? (
                          <CheckCircle2 className="h-6 w-6" />
                        ) : (
                          <CircleDot className="h-6 w-6" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-medium ${
                            task.status === "completed" ? "text-slate-400 line-through" : "text-slate-800"
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="text-slate-400">{task.subject}</span>
                          {task.dueDate && (
                            <span className="text-slate-400">
                              due {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                          <span className={`rounded-full px-2 py-0.5 font-semibold capitalize ${PRIORITY_STYLES[task.priority]}`}>
                            {task.priority}
                          </span>
                        </div>
                      </div>
                      <select
                        value={task.status}
                        onChange={(e) => setStatus(task, e.target.value)}
                        className="rounded-lg border border-forest-200 bg-white px-2 py-1.5 text-xs font-medium text-forest-800 outline-none focus:border-forest-500"
                      >
                        {Object.entries(STATUS_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => remove(task)}
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </FadeIn>
        </div>

        {/* Progress panel */}
        <div className="lg:col-span-2">
          <FadeIn delay={0.1}>
            <Card className="text-center">
              <h3 className="mb-4 font-semibold text-forest-950">Progress</h3>
              <div className="relative mx-auto h-36 w-36">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#dcf3e3" strokeWidth="12" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="#2a9d68"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${(stats.pct / 100) * 327} 327`}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-forest-900">{stats.pct}%</span>
                  <span className="text-xs text-slate-400">completed</span>
                </div>
              </div>
              <div className="mt-5 space-y-1.5 text-sm">
                <p className="flex justify-between rounded-lg bg-forest-50 px-3 py-2">
                  <span className="text-slate-500">Total tasks</span>
                  <span className="font-semibold text-forest-900">{stats.total}</span>
                </p>
                <p className="flex justify-between rounded-lg bg-forest-50 px-3 py-2">
                  <span className="text-slate-500">Completed</span>
                  <span className="font-semibold text-forest-700">{stats.completed}</span>
                </p>
                <p className="flex justify-between rounded-lg bg-forest-50 px-3 py-2">
                  <span className="text-slate-500">Remaining</span>
                  <span className="font-semibold text-slate-700">{stats.total - stats.completed}</span>
                </p>
              </div>
            </Card>
          </FadeIn>
        </div>
      </div>
    </div>
  );
}
