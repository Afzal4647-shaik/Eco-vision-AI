import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp, Bot, Eraser, Sparkles, User } from "lucide-react";
import { api } from "../services/api.js";
import Markdown from "../components/Markdown.jsx";
import { AiModeBadge, Card, PageHeader } from "../components/ui.jsx";
import { useToast } from "../components/Toast.jsx";

export default function Assistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const bottomRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    api
      .chatSuggestions()
      .then((d) => setSuggestions(d.suggestions))
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || busy) return;
    if (message.length > 4000) {
      toast("Message is too long (max 4000 characters).", "error");
      return;
    }
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", content: message, id: Date.now() }]);
    try {
      const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));
      const res = await api.chat(message, history);
      setMessages((m) => [...m, { role: "assistant", content: res.reply, ai_mode: res.ai_mode, id: Date.now() }]);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const lastMode = [...messages].reverse().find((m) => m.ai_mode)?.ai_mode;

  return (
    <div>
      <PageHeader icon={Bot} title="AI Student Assistant" subtitle="Academic Q&A, explanations, study plans & practice questions">
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="inline-flex items-center gap-1.5 rounded-xl border border-forest-200 px-3 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-50"
          >
            <Eraser className="h-4 w-4" /> Clear chat
          </button>
        )}
      </PageHeader>

      <Card className="flex h-[calc(100vh-16rem)] min-h-[28rem] flex-col !p-0">
        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-100">
                <Sparkles className="h-7 w-7 text-forest-600" />
              </span>
              <div>
                <p className="font-semibold text-forest-950">Hi! I'm your AI study assistant.</p>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  Ask about Python, Java, SQL, AI, ML, DSA and more - or request a study plan, learning resources
                  or practice questions.
                </p>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-forest-200 bg-forest-50 px-3 py-1.5 text-xs font-medium text-forest-800 transition hover:border-forest-400 hover:bg-forest-100"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  m.role === "user" ? "bg-forest-600 text-white" : "bg-forest-100 text-forest-700"
                }`}
              >
                {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </span>
              <div className={`max-w-[85%] sm:max-w-[75%] ${m.role === "user" ? "text-right" : ""}`}>
                <div
                  className={`inline-block rounded-2xl px-4 py-2.5 text-left ${
                    m.role === "user"
                      ? "rounded-tr-sm bg-forest-600 text-sm text-white"
                      : "rounded-tl-sm bg-forest-50/70"
                  }`}
                >
                  {m.role === "user" ? <p className="whitespace-pre-wrap">{m.content}</p> : <Markdown text={m.content} />}
                </div>
                {m.ai_mode && <div className="mt-1"><AiModeBadge mode={m.ai_mode} /></div>}
              </div>
            </motion.div>
          ))}

          {busy && (
            <div className="flex gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest-100 text-forest-700">
                <Bot className="h-4 w-4" />
              </span>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-forest-50/70 px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="h-2 w-2 rounded-full bg-forest-400"
                    animate={{ opacity: [0.25, 1, 0.25] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <div className="border-t border-forest-100 p-3 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder="Ask anything academic... (Enter to send, Shift+Enter for a new line)"
              className="max-h-32 flex-1 resize-none rounded-xl border border-forest-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-600 text-white transition hover:bg-forest-700 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send message"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>
          {lastMode === "offline" && messages.length > 0 && (
            <p className="mt-2 text-[11px] text-amber-700">
              Offline engine active - add GEMINI_API_KEY or OPENAI_API_KEY in backend/.env for full AI answers (see
              Settings).
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
