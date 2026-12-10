import { useEffect, useState } from "react";
import {
  ClipboardCopy,
  Download,
  FileText,
  History,
  ListChecks,
  Loader2,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { api } from "../services/api.js";
import { AiModeBadge, Card, EmptyState, FadeIn, PageHeader } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

const LENGTHS = [
  { id: "short", label: "Short", hint: "3-4 sentences" },
  { id: "medium", label: "Medium", hint: "6-8 sentences" },
  { id: "detailed", label: "Detailed", hint: "10-14 sentences" },
];

export default function Summarizer() {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [length, setLength] = useState("medium");
  const [fileName, setFileName] = useState(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const toast = useToast();

  const loadHistory = () =>
    api
      .notesHistory()
      .then((d) => setHistory(d.notes))
      .catch((e) => toast(e.message, "error"));

  useEffect(() => {
    loadHistory();
  }, []);

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = /\.(txt|md|pdf)$/i.test(file.name);
    if (!ok) {
      toast("Only .txt, .md or .pdf files are supported.", "error");
      e.target.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast("File is larger than 10 MB.", "error");
      e.target.value = "";
      return;
    }
    setFileName(file);
    setTitle(file.name.replace(/\.[^.]+$/, ""));
    setText("");
  };

  const clearFile = () => {
    setFileName(null);
    setTitle("");
    const input = document.getElementById("file-input");
    if (input) input.value = "";
  };

  const summarize = async () => {
    if (!fileName && !text.trim()) {
      toast("Paste study text or choose a TXT/PDF file first.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = fileName
        ? await api.summarizeFile(fileName, length)
        : await api.summarizeText(text, length, title);
      setResult(res);
      toast("Notes summarized successfully.");
      loadHistory();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const openNote = async (id) => {
    try {
      const d = await api.getNote(id);
      setResult(d.note);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const removeNote = async (id) => {
    try {
      await api.deleteNote(id);
      if (result?.id === id) setResult(null);
      toast("Note deleted.");
      loadHistory();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const download = () => {
    if (!result) return;
    const blob = new Blob([`# ${result.title}\n\n${result.summary}\n\n## Key points\n${(result.key_points || []).map((p) => `- ${p}`).join("\n")}`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.title.replace(/[^\w-]+/g, "_")}_summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.summary);
      toast("Summary copied to clipboard.");
    } catch {
      toast("Clipboard access was blocked by the browser.", "error");
    }
  };

  return (
    <div>
      <PageHeader icon={FileText} title="Notes Summarizer" subtitle="Turn study material into concise summaries with key points" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Input panel */}
        <div className="space-y-4 lg:col-span-3">
          <FadeIn>
            <Card>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 font-semibold text-forest-950">
                  <Upload className="h-4 w-4 text-forest-600" /> Study material
                </h3>
                <span className="text-xs text-slate-400">{fileName ? "File selected" : `${text.length} characters`}</span>
              </div>

              <label
                htmlFor="file-input"
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-forest-200 bg-forest-50/40 px-4 py-5 text-center transition hover:border-forest-400 hover:bg-forest-50"
              >
                <Upload className="h-6 w-6 text-forest-500" />
                <span className="text-sm font-semibold text-forest-900">Upload a TXT or PDF file</span>
                <span className="text-xs text-slate-500">or click to browse (max 10 MB)</span>
                <input id="file-input" type="file" accept=".txt,.md,.pdf" className="hidden" onChange={onFile} />
              </label>

              {fileName && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-forest-100 px-3 py-2 text-sm text-forest-900">
                  <span className="truncate">{fileName.name}</span>
                  <button onClick={clearFile} className="rounded p-1 hover:bg-forest-200" aria-label="Remove file">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="my-3 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-forest-100" /> or paste text <span className="h-px flex-1 bg-forest-100" />
              </div>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note title (optional)"
                className="mb-2 w-full rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={7}
                placeholder="Paste lecture notes, textbook paragraphs or reference material here..."
                className="w-full resize-y rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Summary length:</span>
                {LENGTHS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setLength(l.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      length === l.id
                        ? "bg-forest-600 text-white"
                        : "border border-forest-200 text-forest-800 hover:bg-forest-50"
                    }`}
                  >
                    {l.label}
                    <span className="ml-1 hidden font-normal opacity-70 sm:inline">({l.hint})</span>
                  </button>
                ))}
              </div>

              <button
                onClick={summarize}
                disabled={busy}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                {busy ? "Summarizing..." : "Summarize notes"}
              </button>
            </Card>
          </FadeIn>

          {/* Result */}
          {result && (
            <FadeIn>
              <Card>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-forest-950">{result.title}</h3>
                  <div className="flex items-center gap-2">
                    <AiModeBadge mode={result.ai_mode?.includes("Offline") ? "offline" : result.ai_mode} />
                    <span className="text-xs text-slate-400">{result.word_count} words processed</span>
                  </div>
                </div>
                <p className="whitespace-pre-wrap rounded-xl bg-forest-50/60 p-4 text-sm leading-relaxed text-slate-700">
                  {result.summary}
                </p>
                {result.key_points?.length > 0 && (
                  <div className="mt-4">
                    <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-forest-950">
                      <ListChecks className="h-4 w-4 text-forest-600" /> Key points
                    </h4>
                    <ul className="space-y-1.5">
                      {result.key_points.map((p, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-forest-400" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={copy}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 px-3 py-2 text-xs font-semibold text-forest-700 transition hover:bg-forest-50"
                  >
                    <ClipboardCopy className="h-3.5 w-3.5" /> Copy
                  </button>
                  <button
                    onClick={download}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 px-3 py-2 text-xs font-semibold text-forest-700 transition hover:bg-forest-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                </div>
              </Card>
            </FadeIn>
          )}
        </div>

        {/* History panel */}
        <div className="lg:col-span-2">
          <FadeIn delay={0.1}>
            <Card>
              <h3 className="mb-3 flex items-center gap-2 font-semibold text-forest-950">
                <History className="h-4 w-4 text-forest-600" /> Recent summaries
              </h3>
              {history.length === 0 ? (
                <EmptyState icon={FileText} title="No summaries yet" hint="Your summarized notes will appear here." />
              ) : (
                <ul className="space-y-2">
                  {history.map((n) => (
                    <li
                      key={n._id}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-forest-100 px-3 py-2.5 transition hover:border-forest-300 hover:bg-forest-50/60"
                    >
                      <button onClick={() => openNote(n._id)} className="min-w-0 flex-1 text-left">
                        <p className="truncate text-sm font-medium text-forest-900">{n.title}</p>
                        <p className="text-[11px] text-slate-400">
                          {n.word_count} words &middot; {new Date(n.created_at).toLocaleDateString()}
                        </p>
                      </button>
                      <button
                        onClick={() => removeNote(n._id)}
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                        aria-label={`Delete ${n.title}`}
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
      </div>
    </div>
  );
}
