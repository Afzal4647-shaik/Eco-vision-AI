"""
AI service with three providers, picked automatically:

1. Gemini        - if GEMINI_API_KEY is set (free-tier friendly).
2. OpenAI-compat - if OPENAI_API_KEY is set (works with OpenAI, Groq,
                   OpenRouter, local Ollama, etc. via OPENAI_BASE_URL).
3. Offline       - built-in rule-based engine. Always available; no key,
                   no internet needed. Clearly marked in API responses
                   via the "ai_mode" field so the UI can label it.

Every route first tries the configured provider and transparently falls
back to the offline engine on any failure, so features never break.
"""

import os

import requests

SYSTEM_PROMPT = (
    "You are an AI Student Assistant for B.Tech computer-science students. "
    "Answer academic questions clearly, explain programming concepts "
    "(Python, Java, SQL, AI, ML, data structures) with short examples, "
    "create study plans when asked, suggest learning resources, and "
    "generate practice questions. Be concise, structured and encouraging."
)


def get_provider():
    if os.getenv("GEMINI_API_KEY", "").strip():
        return "gemini"
    if os.getenv("OPENAI_API_KEY", "").strip():
        return "openai"
    return "offline"


def provider_status():
    provider = get_provider()
    labels = {
        "gemini": "Gemini API (GEMINI_API_KEY configured)",
        "openai": f"OpenAI-compatible API ({os.getenv('OPENAI_MODEL', 'gpt-4o-mini')})",
        "offline": "Offline engine (no API key configured)",
    }
    return {"provider": provider, "configured": provider != "offline", "detail": labels[provider]}


def ai_complete(prompt: str):
    """Chat entry point. Return (reply_text, mode); falls back to the
    offline CHAT engine (intent detection) only in the chat context."""
    provider = get_provider()
    if provider != "offline":
        try:
            text = _call_gemini(prompt) if provider == "gemini" else _call_openai(prompt)
            return text, provider
        except Exception as exc:  # noqa: BLE001 - degrade gracefully, never crash
            print(f"[ai] {provider} request failed ({exc}); using offline engine")
    from services.chat_engine import offline_reply

    return offline_reply(prompt), "offline"


class AIOfflineError(Exception):
    """Raised when a non-chat task (notes/quiz) has no AI provider available."""


def ai_generate_text(prompt: str):
    """Generation entry point for notes/quiz. Unlike ai_complete, this
    NEVER routes to the offline chat engine (which would misinterpret
    prompts containing words like 'resources') - it raises instead, and
    callers fall back to their own purpose-built offline generators."""
    provider = get_provider()
    if provider == "offline":
        raise AIOfflineError("No AI provider configured (set GEMINI_API_KEY or OPENAI_API_KEY)")
    try:
        return _call_gemini(prompt) if provider == "gemini" else _call_openai(prompt)
    except Exception as exc:  # noqa: BLE001
        raise AIOfflineError(f"{provider} request failed: {exc}") from exc


# ---------------------------------------------------------------------------
# Providers
# ---------------------------------------------------------------------------

def _call_gemini(prompt: str) -> str:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={key}"
    )
    body = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 1024},
    }
    resp = requests.post(url, json=body, timeout=60)
    resp.raise_for_status()
    data = resp.json()
    try:
        return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError) as exc:
        raise RuntimeError(f"Unexpected Gemini response shape: {data}") from exc


def _call_openai(prompt: str) -> str:
    key = os.getenv("OPENAI_API_KEY", "").strip()
    base = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").strip().rstrip("/")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
    resp = requests.post(
        f"{base}/chat/completions",
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        json={
            "model": model,
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            "max_tokens": 1024,
            "temperature": 0.7,
        },
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()["choices"][0]["message"]["content"].strip()
