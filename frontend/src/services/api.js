/**
 * Thin REST client for the Flask backend.
 * In dev, Vite proxies /api -> http://localhost:5000 (see vite.config.js).
 * Override with VITE_API_BASE_URL in a .env file if the backend runs elsewhere.
 */
const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

const BASE = API_ORIGIN ? `${API_ORIGIN}/api` : "/api";

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: options.body instanceof FormData ? {} : { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new Error("Cannot reach the backend. Is the Flask server running on port 5000?");
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request("/health"),

  // Chat
  chatSuggestions: () => request("/chat/suggestions"),
  chat: (message, history = []) =>
    request("/chat", { method: "POST", body: JSON.stringify({ message, history }) }),

  // Notes
  summarizeText: (text, length, title) =>
    request("/notes/summarize", {
      method: "POST",
      body: JSON.stringify({ text, length, title }),
    }),
  summarizeFile: (file, length) => {
    const form = new FormData();
    form.append("file", file);
    form.append("length", length);
    return request("/notes/summarize", { method: "POST", body: form });
  },
  notesHistory: () => request("/notes/history"),
  getNote: (id) => request(`/notes/${id}`),
  deleteNote: (id) => request(`/notes/${id}`, { method: "DELETE" }),

  // Quiz
  generateQuiz: (payload) =>
    request("/quiz/generate", { method: "POST", body: JSON.stringify(payload) }),
  quizList: () => request("/quiz/list"),
  submitQuiz: (id, answers) =>
    request(`/quiz/${id}/submit`, { method: "POST", body: JSON.stringify({ answers }) }),
  deleteQuiz: (id) => request(`/quiz/${id}`, { method: "DELETE" }),

  // Planner
  listTasks: () => request("/planner/tasks"),
  createTask: (payload) =>
    request("/planner/tasks", { method: "POST", body: JSON.stringify(payload) }),
  updateTask: (id, payload) =>
    request(`/planner/tasks/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteTask: (id) => request(`/planner/tasks/${id}`, { method: "DELETE" }),

  // Insights
  dashboard: () => request("/dashboard"),
  analytics: () => request("/analytics"),
};
