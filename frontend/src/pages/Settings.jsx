import { useEffect, useState } from "react";
import {
  Database,
  HardDrive,
  KeyRound,
  Loader2,
  MonitorSmartphone,
  RefreshCcw,
  Server,
  Settings as SettingsIcon,
} from "lucide-react";
import { api } from "../services/api.js";
import { Card, FadeIn, PageHeader, Spinner } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Settings() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    api
      .health()
      .then(setHealth)
      .catch((e) => {
        setHealth(null);
        toast(e.message, "error");
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const testConnection = async () => {
    setTesting(true);
    try {
      const h = await api.health();
      setHealth(h);
      toast(`Backend is healthy. AI: ${h.ai?.provider}, DB: ${h.db?.mode}.`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setTesting(false);
    }
  };

  if (loading) return <Spinner label="Checking configuration..." />;

  const aiConfigured = health?.ai?.configured;
  const dbMode = health?.db?.mode;

  return (
    <div>
      <PageHeader icon={SettingsIcon} title="Settings" subtitle="System status and configuration guide">
        <button
          onClick={testConnection}
          disabled={testing}
          className="inline-flex items-center gap-1.5 rounded-xl bg-forest-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-forest-700 disabled:opacity-50"
        >
          {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
          Test backend connection
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Status cards */}
        <FadeIn>
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <Server className="h-4 w-4 text-forest-600" /> Current status
            </h3>
            {!health ? (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                Backend not reachable - start it with <code className="rounded bg-red-100 px-1">python app.py</code> in the
                backend folder.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-forest-50/70 p-3">
                  <div>
                    <p className="text-sm font-semibold text-forest-950">AI provider</p>
                    <p className="text-xs text-slate-500">{health.ai?.detail}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${aiConfigured ? "bg-forest-600 text-white" : "bg-amber-500 text-white"}`}>
                    {aiConfigured ? "CONNECTED" : "OFFLINE MODE"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-forest-50/70 p-3">
                  <div>
                    <p className="text-sm font-semibold text-forest-950">Database</p>
                    <p className="text-xs text-slate-500">{health.db?.detail}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white ${dbMode === "mongodb" ? "bg-forest-600" : "bg-sky-600"}`}>
                    {dbMode === "mongodb" ? <Database className="h-3 w-3" /> : <HardDrive className="h-3 w-3" />}
                    {dbMode === "mongodb" ? "MONGODB" : "LOCAL FILE"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-forest-50/70 p-3">
                  <div>
                    <p className="text-sm font-semibold text-forest-950">API version</p>
                    <p className="text-xs text-slate-500">{health.service}</p>
                  </div>
                  <span className="rounded-full bg-forest-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    v{health.version}
                  </span>
                </div>
              </div>
            )}
          </Card>
        </FadeIn>

        {/* Setup guide */}
        <FadeIn delay={0.1}>
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <KeyRound className="h-4 w-4 text-forest-600" /> How to enable full AI &amp; MongoDB
            </h3>
            <ol className="list-decimal space-y-3 pl-4 text-sm leading-relaxed text-slate-600">
              <li>
                Copy <code className="rounded bg-forest-50 px-1 font-mono text-xs">backend/.env.example</code> to{" "}
                <code className="rounded bg-forest-50 px-1 font-mono text-xs">backend/.env</code>.
              </li>
              <li>
                Get a <strong className="text-forest-900">free Gemini API key</strong> from{" "}
                <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="font-semibold text-forest-700 underline">
                  aistudio.google.com
                </a>{" "}
                and set <code className="rounded bg-forest-50 px-1 font-mono text-xs">GEMINI_API_KEY</code>.
              </li>
              <li>
                (Optional) For MongoDB, install it locally or create a free Atlas cluster, then set{" "}
                <code className="rounded bg-forest-50 px-1 font-mono text-xs">MONGODB_URI</code>. Without it the app
                automatically uses the local JSON store - everything still works, data just lives in a file.
              </li>
              <li>Restart the Flask server. Status above will flip to CONNECTED / MONGODB.</li>
            </ol>
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              Secrets are read only from backend environment variables - no API keys are ever bundled in the frontend
              code.
            </p>
          </Card>
        </FadeIn>

        <FadeIn delay={0.15} className="lg:col-span-2">
          <Card>
            <h3 className="mb-4 flex items-center gap-2 font-semibold text-forest-950">
              <MonitorSmartphone className="h-4 w-4 text-forest-600" /> Runtime notes
            </h3>
            <div className="grid grid-cols-1 gap-4 text-sm text-slate-600 sm:grid-cols-3">
              <div className="rounded-xl border border-forest-100 p-3.5">
                <p className="font-semibold text-forest-900">Frontend URL</p>
                <p className="mt-1 text-xs">Development: http://localhost:5173 (Vite proxies /api to port 5000)</p>
              </div>
              <div className="rounded-xl border border-forest-100 p-3.5">
                <p className="font-semibold text-forest-900">Backend URL</p>
                <p className="mt-1 text-xs">http://localhost:5000 &middot; try /api/health for the status JSON</p>
              </div>
              <div className="rounded-xl border border-forest-100 p-3.5">
                <p className="font-semibold text-forest-900">Offline guarantees</p>
                <p className="mt-1 text-xs">No key? Chat, summaries and quizzes still work through the built-in engines, clearly labelled.</p>
              </div>
            </div>
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}
