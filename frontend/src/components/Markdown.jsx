/**
 * Dependency-free minimal Markdown renderer for AI replies.
 * Supports: fenced code blocks, **bold**, `inline code`, "- " bullets,
 * "1. " numbered lines, "---" separators and plain paragraphs.
 */
import React from "react";

function renderInline(text) {
  // Split on **bold** and `code` tokens, escaping HTML is unnecessary
  // because we build React elements (never dangerouslySetInnerHTML).
  const parts = [];
  let rest = text;
  let key = 0;
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/;
  while (rest.length) {
    const match = rest.match(pattern);
    if (!match) {
      parts.push(rest);
      break;
    }
    if (match.index > 0) parts.push(rest.slice(0, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else {
      parts.push(
        <code className="inline" key={key++}>
          {token.slice(1, -1)}
        </code>
      );
    }
    rest = rest.slice(match.index + token.length);
  }
  return parts;
}

export default function Markdown({ text }) {
  const lines = String(text || "").split("\n");
  const blocks = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith("```")) {
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence
      blocks.push(
        <pre key={key++}>
          <code>{code.join("\n")}</code>
        </pre>
      );
      continue;
    }

    if (line.trim() === "---") {
      blocks.push(<hr key={key++} />);
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      blocks.push(
        <p className="md-bullet" key={key++}>
          {renderInline(line.replace(/^\s*[-*]\s+/, ""))}
        </p>
      );
      i += 1;
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const content = line.replace(/^\s*\d+[.)]\s+/, "");
      blocks.push(
        <p key={key++}>
          <span className="mr-1.5 font-semibold text-forest-700">{line.trim().match(/^\d+/)[0]}.</span>
          {renderInline(content)}
        </p>
      );
      i += 1;
      continue;
    }

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    blocks.push(<p key={key++}>{renderInline(line.trim())}</p>);
    i += 1;
  }

  return <div className="md-reply text-sm leading-relaxed text-slate-700">{blocks}</div>;
}
