"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  BrainCircuit,
  Send,
  Sparkles,
  Database,
  Newspaper,
  Compass,
  Route,
  NotebookPen,
  Loader2,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { AVAILABLE_MODELS, DEFAULT_CHAT_MODEL } from "@/lib/ai-constants";
import { cn } from "@/lib/utils";
import { MarkdownView } from "@/components/markdown-view";

const STARTER_PROMPTS = [
  "Search my second brain for what I have on Pawan Kalyan and Janasena",
  "Add Pardeep Narwal to my Kabaddi vaults with his chronological timeline",
  "Fetch live news on Kakinada, Andhra Pradesh and FC Barcelona",
  "Save a new learning note about pgvector HNSW indexing in Studio",
  "Re-index my entire knowledge base into pgvector",
];

export function AiLabClient({
  initialModel = DEFAULT_CHAT_MODEL,
  vectorCount,
  vaultCount,
  journeyCount,
  postCount,
}: {
  initialModel?: string;
  vectorCount: number;
  vaultCount: number;
  journeyCount: number;
  postCount: number;
}) {
  const [selectedModel, setSelectedModel] = useState(initialModel);
  const [input, setInput] = useState("");

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/ai/chat",
        body: {
          model: selectedModel,
        },
      }),
    [selectedModel]
  );

  const { messages, sendMessage, status, error } = useChat({
    transport,
  });

  const isBusy = status === "submitted" || status === "streaming";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isBusy) return;
    sendMessage({ text: input });
    setInput("");
  }

  return (
    <div className="flex h-[calc(100dvh-11rem)] min-w-0 flex-col gap-3 md:h-[calc(100dvh-4.5rem)] md:gap-4">
      {/* Header & RAG Telemetry */}
      <div className="surface-card flex flex-col justify-between gap-3 rounded-3xl p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-amber-400" />
            <h1 className="text-xl font-extrabold text-[var(--text-primary)]">
              AI Second Brain &amp; Agent Lab
            </h1>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            pgvector RAG · ToolLoopAgent · Generative UI · Vercel AI Gateway
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-400">
            <Database className="h-3 w-3" />
            {vectorCount} vectors · {vaultCount} vaults · {journeyCount} journey ·{" "}
            {postCount} posts
          </span>

          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="surface-elevated rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
          >
            {AVAILABLE_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} ({m.tier})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="surface-card flex-1 space-y-4 overflow-y-auto rounded-3xl p-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-2xl py-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-zinc-950">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Ask your Second Brain or command an Agent
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Try searching your notes, creating new Interest Vaults on the fly,
              pulling live Kakinada or sports RSS updates, or saving learnings.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage({ text: prompt })}
                  className="surface-elevated rounded-xl px-3.5 py-2 text-left text-xs text-[var(--text-primary)] transition hover:border-amber-400/50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex flex-col gap-2",
                message.role === "user" ? "items-end" : "items-start"
              )}
            >
              <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {message.role === "user" ? "You" : "Universe AI"}
              </span>

              <div
                className={cn(
                  "max-w-3xl space-y-3 rounded-2xl px-4 py-3 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-sky-500/20 text-sky-50 border border-sky-400/30"
                    : "bg-[#0e121b] text-slate-200 border border-white/10"
                )}
              >
                {message.parts.map((part, idx) => {
                  if (part.type === "text") {
                    return message.role === "user" ? (
                      <div key={idx} className="whitespace-pre-line">
                        {part.text}
                      </div>
                    ) : (
                      <MarkdownView key={idx} content={part.text} />
                    );
                  }

                  // Generative UI for tool-searchSecondBrain
                  if (part.type === "tool-searchSecondBrain") {
                    if (part.state !== "output-available") {
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400"
                        >
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                          Searching pgvector RAG &amp; knowledge base...
                        </div>
                      );
                    }
                    const out = part.output as {
                      ragMode: string;
                      vectorMatches?: Array<{
                        sourceType: string;
                        title: string;
                        snippet: string;
                      }>;
                      vaults?: Array<{
                        slug: string;
                        name: string;
                        category: string;
                      }>;
                    };
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-sky-400/25 bg-sky-500/[0.06] p-3 text-xs"
                      >
                        <p className="font-semibold text-sky-300">
                          Second Brain Retrieval ({out.ragMode})
                        </p>
                        {out.vaults && out.vaults.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {out.vaults.map((v) => (
                              <Link
                                key={v.slug}
                                href={`/vaults/${v.slug}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-1 text-[11px] text-white hover:border-sky-400"
                              >
                                <Compass className="h-3 w-3 text-sky-400" />
                                {v.name}
                              </Link>
                            ))}
                          </div>
                        )}
                        {out.vectorMatches && out.vectorMatches.length > 0 && (
                          <p className="mt-2 text-[11px] text-slate-400">
                            Matched {out.vectorMatches.length} semantic chunks.
                          </p>
                        )}
                      </div>
                    );
                  }

                  // Generative UI for tool-saveInterestVault
                  if (part.type === "tool-saveInterestVault") {
                    if (part.state !== "output-available") {
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400"
                        >
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                          Structuring &amp; saving Interest Vault...
                        </div>
                      );
                    }
                    const out = part.output as {
                      vault?: {
                        slug: string;
                        name: string;
                        category: string;
                        tagline: string;
                        nivritiStatus: string;
                        timelineCount: number;
                      };
                    };
                    if (!out.vault) return null;
                    return (
                      <Link
                        key={idx}
                        href={`/vaults/${out.vault.slug}`}
                        className="block rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs transition hover:border-emerald-400"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-emerald-300">
                            Saved Vault: {out.vault.name}
                          </span>
                          <span className="uppercase text-[10px] text-slate-300">
                            {out.vault.category}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-200">{out.vault.tagline}</p>
                        <p className="mt-1 text-[11px] text-emerald-200">
                          {out.vault.timelineCount} milestones ·{" "}
                          {out.vault.nivritiStatus} → Open Vault
                        </p>
                      </Link>
                    );
                  }

                  // Generative UI for tool-fetchLiveNews
                  if (part.type === "tool-fetchLiveNews") {
                    if (part.state !== "output-available") {
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400"
                        >
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                          Fetching live RSS headlines...
                        </div>
                      );
                    }
                    const out = part.output as {
                      query: string;
                      articles?: Array<{
                        title: string;
                        source: string;
                        url: string;
                      }>;
                    };
                    return (
                      <div
                        key={idx}
                        className="space-y-2 rounded-xl border border-white/12 bg-white/[0.03] p-3 text-xs"
                      >
                        <p className="flex items-center gap-1.5 font-semibold text-amber-300">
                          <Newspaper className="h-3.5 w-3.5" />
                          Live RSS Results for &ldquo;{out.query}&rdquo;
                        </p>
                        <div className="space-y-1.5">
                          {(out.articles ?? []).slice(0, 4).map((a, i) => (
                            <a
                              key={i}
                              href={a.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                            >
                              <span className="line-clamp-1">{a.title}</span>
                              <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                            </a>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  // Generative UI for post / journey / reindex
                  if (
                    part.type === "tool-savePostOrNote" ||
                    part.type === "tool-saveJourneyMilestone" ||
                    part.type === "tool-reindexKnowledgeBase"
                  ) {
                    if (part.state !== "output-available") {
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400"
                        >
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                          Running agent action...
                        </div>
                      );
                    }
                    const href =
                      part.type === "tool-saveJourneyMilestone"
                        ? "/journey"
                        : "/studio";
                    const Icon =
                      part.type === "tool-saveJourneyMilestone"
                        ? Route
                        : NotebookPen;
                    return (
                      <Link
                        key={idx}
                        href={href}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200"
                      >
                        <Icon className="h-3.5 w-3.5" />
                        Action completed &amp; indexed in Second Brain → View
                      </Link>
                    );
                  }

                  return null;
                })}
              </div>
            </div>
          ))
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold">AI Gateway Notice</p>
              <p className="mt-1">{error.message}</p>
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="surface-card flex items-center gap-2 rounded-2xl p-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your Second Brain, add a new profile, fetch Kakinada news, or log a learning..."
          className="flex-1 bg-transparent px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isBusy || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-50"
        >
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          Send
        </button>
      </form>
    </div>
  );
}
