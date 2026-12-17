"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|_([^_]+)_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      const label = match[2];
      const href = match[3];
      const isInternal = href.startsWith("/");
      if (isInternal) {
        tokens.push(
          <Link
            key={`ln-${key++}`}
            href={href}
            className="font-semibold text-amber-400 underline decoration-amber-400/40 underline-offset-2 hover:text-amber-300"
          >
            {label}
          </Link>
        );
      } else {
        tokens.push(
          <a
            key={`ax-${key++}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-sky-400 underline decoration-sky-400/40 underline-offset-2 hover:text-sky-300"
          >
            {label}
            <ExternalLink className="inline h-3 w-3 shrink-0" />
          </a>
        );
      }
    } else if (match[4]) {
      tokens.push(
        <strong key={`b-${key++}`} className="font-bold text-[var(--text-primary)]">
          {match[4]}
        </strong>
      );
    } else if (match[5]) {
      tokens.push(
        <code
          key={`c-${key++}`}
          className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.88em] text-amber-300"
        >
          {match[5]}
        </code>
      );
    } else if (match[6]) {
      tokens.push(
        <em key={`i-${key++}`} className="italic text-[var(--text-secondary)]">
          {match[6]}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function MarkdownView({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={`pre-${blockKey++}`}
          className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-black/40 p-3 font-mono text-xs text-emerald-300"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      blocks.push(
        <p
          key={`h-${blockKey++}`}
          className={cn(
            "font-extrabold tracking-tight text-[var(--text-primary)]",
            level === 1 && "text-base",
            level === 2 && "text-sm",
            level === 3 && "text-xs uppercase tracking-wider text-amber-400"
          )}
        >
          {renderInline(text)}
        </p>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${blockKey++}`}
          className="rounded-r-xl border-l-2 border-amber-400/60 bg-amber-400/5 px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${blockKey++}`}
          className="space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)] list-disc marker:text-amber-400"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Regular paragraph (group consecutive non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !/^\s*[-*]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p
        key={`p-${blockKey++}`}
        className="text-sm leading-relaxed text-[var(--text-secondary)]"
      >
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className={cn("space-y-2.5", className)}>{blocks}</div>;
}
