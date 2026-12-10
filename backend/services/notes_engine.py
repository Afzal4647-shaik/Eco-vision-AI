"""
Notes summarization engine.

- Text extraction from TXT and PDF (pypdf).
- AI summarization when a provider is configured (ai_service).
- Offline extractive summarizer (word-frequency scoring) that genuinely
  works with no API key: picks the most representative sentences and
  top key terms from the provided text.
"""

import math
import re
from collections import Counter

from services import ai_service

STOPWORDS = set(
    """a about above after again against all am an and any are aren't as at be because been
    before being below between both but by can cannot could couldn't did didn't do does doesn't
    doing don't down during each few for from further had hadn't has hasn't have haven't having
    he her here hers herself him himself his how i if in into is isn't it its itself let's me
    more most mustn't my myself no nor not of off on once only or other ought our ours ourselves
    out over own same shan't she should shouldn't so some such than that the their theirs them
    themselves then there these they this those through to too under until up very was wasn't we
    were weren't what when where which while who whom why with won't would wouldn't you your
    yours yourself yourselves also using used use one two three first second etc e.g i.e figure
    example note chapter given called thus however therefore may might will shall must""".split()
)


# ---------------------------------------------------------------------------
# Text extraction
# ---------------------------------------------------------------------------

def extract_text(file_storage):
    """Return (text, filename). Supports .txt and .pdf uploads."""
    filename = file_storage.filename or "upload"
    lower = filename.lower()
    raw = file_storage.read()
    if lower.endswith(".pdf"):
        try:
            from pypdf import PdfReader
            from io import BytesIO

            reader = PdfReader(BytesIO(raw))
            pages = [(page.extract_text() or "") for page in reader.pages]
            text = "\n".join(pages).strip()
            if not text:
                raise ValueError("No extractable text found in this PDF (it may be a scanned image).")
            return text, filename
        except ImportError:
            raise RuntimeError("PDF support requires the 'pypdf' package: pip install -r requirements.txt")
    if lower.endswith(".txt") or lower.endswith(".md"):
        return raw.decode("utf-8", errors="replace").strip(), filename
    raise ValueError("Unsupported file type. Please upload a .txt or .pdf file.")


# ---------------------------------------------------------------------------
# AI path
# ---------------------------------------------------------------------------

def summarize_with_ai(text: str, length: str):
    instruction = {
        "short": "Summarize in 3-4 sentences.",
        "medium": "Summarize in 6-8 sentences.",
        "detailed": "Write a detailed summary of 10-14 sentences.",
    }[length]
    prompt = (
        f"{instruction}\nThen add a section starting with 'KEY POINTS:' listing the "
        "5-8 most important bullet points.\n\nSTUDY MATERIAL:\n"
        f"{text[:24000]}"
    )
    reply = ai_service.ai_generate_text(prompt)
    return reply, ai_service.get_provider()


# ---------------------------------------------------------------------------
# Offline extractive engine
# ---------------------------------------------------------------------------

def _sentences(text):
    parts = re.split(r"(?<=[.!?])\s+", re.sub(r"\s+", " ", text).strip())
    return [s.strip() for s in parts if len(s.strip().split()) >= 4]


def _word_frequencies(sentences):
    freq = Counter()
    for sentence in sentences:
        for word in re.findall(r"[a-zA-Z']{3,}", sentence.lower()):
            if word not in STOPWORDS:
                freq[word] += 1
    if freq:
        top = max(freq.values())
        for word in freq:
            freq[word] /= top
    return freq


def _score_sentence(sentence, freq):
    words = re.findall(r"[a-zA-Z']{3,}", sentence.lower())
    if not words:
        return 0.0
    base = sum(freq.get(w, 0) for w in words) / math.sqrt(len(words))
    # Slight bonus for definition-style sentences that teach concepts.
    if re.search(r"\b(is|are|means|refers to|defined as|consists of)\b", sentence.lower()):
        base *= 1.15
    return base


def offline_summarize(text: str, length: str):
    sentences = _sentences(text)
    if not sentences:
        return (
            "The provided text is too short to summarize. Paste at least a few "
            "full sentences of study material."
        ), ["Add more detailed material for better results"], "offline"

    freq = _word_frequencies(sentences)
    scored = [(i, s, _score_sentence(s, freq)) for i, s in enumerate(sentences)]

    target = {"short": 0.15, "medium": 0.3, "detailed": 0.45}[length]
    count = max(2, min(len(sentences), math.ceil(len(sentences) * target)))
    top = sorted(sorted(scored, key=lambda t: t[2], reverse=True)[:count], key=lambda t: t[0])

    summary = " ".join(s for _, s, _ in top)

    # Key terms: highest frequency content words, with their common source words.
    key_terms = [w for w, _ in freq.most_common(8)]
    key_points = [
        f"{term.capitalize()} appears throughout the material - a core concept of this topic."
        for term in key_terms[:5]
    ]
    if top:
        key_points.append(f"Opening idea: {sentences[0][:140]}")

    note = "Offline extractive summary."
    return summary, key_points, "offline", note
