import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { ToastProvider } from "./components/Toast.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Assistant from "./pages/Assistant.jsx";
import Summarizer from "./pages/Summarizer.jsx";
import QuizGenerator from "./pages/QuizGenerator.jsx";
import Planner from "./pages/Planner.jsx";
import Analytics from "./pages/Analytics.jsx";
import About from "./pages/About.jsx";
import Settings from "./pages/Settings.jsx";

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/summarizer" element={<Summarizer />} />
            <Route path="/quiz" element={<QuizGenerator />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/about" element={<About />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Dashboard />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}
