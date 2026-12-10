import {
  Bot,
  BrainCircuit,
  CalendarDays,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  Target,
  Users,
} from "lucide-react";
import { Card, FadeIn, PageHeader } from "../components/ui.jsx";

const FEATURES = [
  { icon: Bot, title: "Agentic AI Assistant", desc: "Chat-based academic help: concept explanations, study plans, resources and practice questions for Python, Java, SQL, AI, ML and DSA." },
  { icon: FileText, title: "Notes Summarization", desc: "Upload TXT/PDF or paste text and get structured summaries with key points, powered by AI with an offline fallback engine." },
  { icon: FlaskConical, title: "Quiz Generation", desc: "Auto-generate MCQ quizzes from a topic or your own material, take them in-app and get instant scoring with explanations." },
  { icon: CalendarDays, title: "Study Planner", desc: "Create, track and complete study tasks with priorities, subjects and due dates, plus a live progress ring." },
  { icon: LayoutDashboard, title: "Dashboard", desc: "A single view of your activity: usage stats, weekly chart, recent actions and quick-access buttons." },
  { icon: BrainCircuit, title: "Analytics", desc: "Visual insights: weekly activity trend, quiz score history, study focus areas and planner status." },
];

const STACK = [
  "React.js", "Vite", "Tailwind CSS", "JavaScript", "Lucide Icons", "Recharts", "Framer Motion",
  "Python", "Flask", "REST API", "MongoDB", "Offline fallback engine",
];

export default function About() {
  return (
    <div>
      <PageHeader icon={GraduationCap} title="About the Project" subtitle="B.Tech 5th Semester Mini Project - 2026-27" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Project identity */}
        <FadeIn className="lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-600 text-white shadow-card">
                <GraduationCap className="h-9 w-9" />
              </span>
              <div>
                <h2 className="text-2xl font-bold text-forest-950">AI-Powered Student Assistant</h2>
                <p className="text-sm text-slate-500">An integrated study companion for engineering students</p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                <strong className="text-forest-900">Problem statement:</strong> engineering students juggle
                unorganized notes, scattered revision material and no clear picture of their preparation. This
                project combines an agentic AI assistant, automatic summarization, quiz generation and a study
                planner into one application, so students can study, practice and track progress in a single place.
              </p>
              <p>
                <strong className="text-forest-900">Objective:</strong> build a professional full-stack web
                application with a React frontend and a Flask REST API, integrating AI features that work offline
                out of the box and upgrade automatically when an AI API key is configured, with all user data
                persisted (MongoDB, or a built-in local store fallback).
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-forest-50/70 p-3.5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-forest-600">
                  <Users className="h-3.5 w-3.5" /> Team
                </p>
                <p className="mt-1.5 text-lg font-bold text-forest-950">Code Raiders</p>
                <p className="text-sm text-slate-600">Team lead: Abhishek Trivedi</p>
                <p className="text-sm text-slate-500">USN: 1DI24CA001</p>
              </div>
              <div className="rounded-xl bg-forest-50/70 p-3.5">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-forest-600">
                  <Target className="h-3.5 w-3.5" /> Academics
                </p>
                <p className="mt-1.5 text-sm font-semibold text-forest-950">ACET, Kamakshipura</p>
                <p className="text-sm text-slate-600">B.Tech - 5th Semester</p>
                <p className="text-sm text-slate-500">Academic year 2026-27</p>
              </div>
            </div>
          </Card>
        </FadeIn>

        {/* Tech stack */}
        <FadeIn delay={0.1}>
          <Card className="h-full">
            <h3 className="font-semibold text-forest-950">Technology stack</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {STACK.map((tech) => (
                <span key={tech} className="rounded-full bg-forest-100 px-3 py-1.5 text-xs font-semibold text-forest-800">
                  {tech}
                </span>
              ))}
            </div>
            <div className="mt-5 space-y-2 text-sm text-slate-600">
              <p><strong className="text-forest-900">Frontend:</strong> React + Vite + Tailwind, Recharts, Framer Motion, Lucide icons.</p>
              <p><strong className="text-forest-900">Backend:</strong> Python Flask REST API with modular routes/services/models.</p>
              <p><strong className="text-forest-900">Storage:</strong> MongoDB, with an automatic local JSON fallback so the demo never breaks.</p>
              <p><strong className="text-forest-900">AI:</strong> Gemini or any OpenAI-compatible API via environment variables; built-in offline engine otherwise.</p>
            </div>
          </Card>
        </FadeIn>
      </div>

      {/* Features */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, desc }, i) => (
          <FadeIn key={title} delay={0.05 * i}>
            <Card className="h-full transition hover:shadow-card-hover">
              <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="font-semibold text-forest-950">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{desc}</p>
            </Card>
          </FadeIn>
        ))}
      </div>
    </div>
  );
}
