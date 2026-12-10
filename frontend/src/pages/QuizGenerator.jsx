import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  FlaskConical,
  History,
  Loader2,
  RefreshCcw,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { api } from "../services/api.js";
import { AiModeBadge, Card, EmptyState, FadeIn, PageHeader } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

const BLANK = { topic: "", text: "", count: 5, difficulty: "medium" };

export default function QuizGenerator() {
  const [form, setForm] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const toast = useToast();

  const loadHistory = () =>
    api
      .quizList()
      .then((d) => setHistory(d.quizzes))
      .catch((e) => toast(e.message, "error"));

  useEffect(() => {
    loadHistory();
  }, []);

  const generate = async () => {
    if (!form.topic.trim() && !form.text.trim()) {
      toast("Enter a topic or paste study material first.", "error");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await api.generateQuiz(form);
      setQuiz(res);
      setAnswers(Array(res.questions.length).fill(-1));
      toast(`Generated ${res.questions.length} questions.`);
      loadHistory();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const retake = (q) => {
    setQuiz(q);
    setAnswers(Array(q.questions.length).fill(-1));
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    if (answers.some((a) => a === -1)) {
      toast("Please answer every question before submitting.", "error");
      return;
    }
    try {
      const res = await api.submitQuiz(quiz.id, answers);
      setResult(res);
      toast(`Quiz submitted - you scored ${res.score}/${res.total}.`);
      loadHistory();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const removeQuiz = async (id) => {
    try {
      await api.deleteQuiz(id);
      if (quiz?.id === id) {
        setQuiz(null);
        setResult(null);
      }
      toast("Quiz deleted.");
      loadHistory();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div>
      <PageHeader icon={FlaskConical} title="Quiz Generator" subtitle="Auto-generate MCQ practice quizzes from a topic or your material" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          {/* Generator */}
          <FadeIn>
            <Card>
              <input
                value={form.topic}
                onChange={(e) => setField("topic", e.target.value)}
                placeholder="Topic (e.g. Python, SQL joins, Machine Learning...)"
                className="w-full rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
              <div className="my-3 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-forest-100" /> and/or paste material <span className="h-px flex-1 bg-forest-100" />
              </div>
              <textarea
                value={form.text}
                onChange={(e) => setField("text", e.target.value)}
                rows={5}
                placeholder="Paste study text and the quiz will be built from it..."
                className="w-full resize-y rounded-xl border border-forest-200 px-3.5 py-2.5 text-sm outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Questions: {form.count}</label>
                  <input
                    type="range"
                    min="2"
                    max="10"
                    value={form.count}
                    onChange={(e) => setField("count", Number(e.target.value))}
                    className="mt-1 w-full accent-forest-600"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500">Difficulty</label>
                  <div className="mt-1 flex gap-2">
                    {["easy", "medium", "hard"].map((d) => (
                      <button
                        key={d}
                        onClick={() => setField("difficulty", d)}
                        className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold capitalize transition ${
                          form.difficulty === d
                            ? "bg-forest-600 text-white"
                            : "border border-forest-200 text-forest-800 hover:bg-forest-50"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                onClick={generate}
                disabled={busy}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {busy ? "Generating..." : "Generate quiz"}
              </button>
              {quiz?.note && <p className="mt-2 text-[11px] text-amber-700">{quiz.note}</p>}
            </Card>
          </FadeIn>

          {/* Taking the quiz */}
          {quiz && !result && (
            <FadeIn>
              <Card>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-forest-950">Quiz: {quiz.topic}</h3>
                  <AiModeBadge mode={quiz.ai_mode} />
                </div>
                <ol className="space-y-5">
                  {quiz.questions.map((q, qi) => (
                    <li key={qi}>
                      <p className="text-sm font-semibold text-slate-800">
                        {qi + 1}. {q.question}
                      </p>
                      <div className="mt-2 grid gap-2">
                        {q.options.map((opt, oi) => {
                          const selected = answers[qi] === oi;
                          return (
                            <button
                              key={oi}
                              onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                              className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                                selected
                                  ? "border-forest-500 bg-forest-50 font-medium text-forest-900 ring-1 ring-forest-400"
                                  : "border-slate-200 text-slate-600 hover:border-forest-300 hover:bg-forest-50/50"
                              }`}
                            >
                              <span className="mr-2 font-bold text-forest-600">{"ABCD"[oi]}</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  ))}
                </ol>
                <button
                  onClick={submit}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-700"
                >
                  <CheckCircle2 className="h-4 w-4" /> Submit quiz
                </button>
              </Card>
            </FadeIn>
          )}

          {/* Result & review */}
          {quiz && result && (
            <FadeIn>
              <Card>
                <div className="flex flex-col items-center gap-2 py-4 text-center">
                  <Award className={`h-12 w-12 ${result.percentage >= 60 ? "text-forest-500" : "text-amber-500"}`} />
                  <p className="text-3xl font-bold text-forest-900">
                    {result.score} / {result.total}
                  </p>
                  <p className="text-sm text-slate-500">
                    {result.percentage}% correct &middot;{" "}
                    {result.percentage >= 80 ? "Excellent!" : result.percentage >= 60 ? "Good, keep going!" : "Review the material and retry"}
                  </p>
                  <button
                    onClick={() => retake(quiz)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-forest-200 px-3.5 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-50"
                  >
                    <RefreshCcw className="h-4 w-4" /> Retake quiz
                  </button>
                </div>
                <div className="mt-4 space-y-3 border-t border-forest-100 pt-4">
                  {result.results.map((r, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border p-3.5 ${r.correct ? "border-forest-200 bg-forest-50/50" : "border-red-200 bg-red-50/50"}`}
                    >
                      <p className="flex items-start gap-2 text-sm font-semibold text-slate-800">
                        {r.correct ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                        )}
                        {i + 1}. {r.question}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500">
                        Your answer: <span className={r.correct ? "text-forest-700" : "text-red-600"}>{r.chosen >= 0 ? r.options[r.chosen] : "skipped"}</span>
                        {!r.correct && (
                          <>
                            {" "} &middot; Correct: <span className="text-forest-700">{r.options[r.answer]}</span>
                          </>
                        )}
                      </p>
                      {r.explanation && <p className="mt-1 text-xs text-slate-500">{r.explanation}</p>}
                    </div>
                  ))}
                </div>
              </Card>
            </FadeIn>
          )}
        </div>

        {/* History */}
        <div className="lg:col-span-2">
          <FadeIn delay={0.1}>
            <Card>
              <h3 className="mb-3 flex items-center gap-2 font-semibold text-forest-950">
                <History className="h-4 w-4 text-forest-600" /> Past quizzes
              </h3>
              {history.length === 0 ? (
                <EmptyState icon={FlaskConical} title="No quizzes yet" hint="Generate your first quiz to see it here." />
              ) : (
                <ul className="space-y-2">
                  {history.map((q) => (
                    <li
                      key={q._id}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-forest-100 px-3 py-2.5 transition hover:border-forest-300 hover:bg-forest-50/60"
                    >
                      <button onClick={() => retake(q)} className="min-w-0 flex-1 text-left">
                        <p className="truncate text-sm font-medium text-forest-900">{q.topic}</p>
                        <p className="text-[11px] text-slate-400">
                          {q.question_count} questions &middot; {q.difficulty} &middot;{" "}
                          {new Date(q.created_at).toLocaleDateString()}
                        </p>
                      </button>
                      <button
                        onClick={() => removeQuiz(q._id)}
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                        aria-label={`Delete quiz ${q.topic}`}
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
