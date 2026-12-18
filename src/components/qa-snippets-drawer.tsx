"use client";

import { useState } from "react";
import { Code2, Copy, Check, X, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type SnippetTemplate = {
  id: string;
  category: "Playwright" | "k6" | "JMeter" | "AI in QA";
  title: string;
  description: string;
  code: string;
};

const QA_SNIPPETS: SnippetTemplate[] = [
  {
    id: "playwright-auth-api",
    category: "Playwright",
    title: "Playwright API + UI Auth Reuse Fixture",
    description: "Authenticate once via API and reuse storageState across E2E workers.",
    code: `import { test as setup, expect } from '@playwright/test';

const authFile = 'playwright/.auth/user.json';

setup('authenticate once', async ({ request }) => {
  const res = await request.post('/api/auth/sign-in/email', {
    data: { email: process.env.QA_EMAIL, password: process.env.QA_PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
  await request.storageState({ path: authFile });
});`,
  },
  {
    id: "k6-slo-load",
    category: "k6",
    title: "k6 Ramping Load + p95 Thresholds",
    description: "Baseline performance test enforcing < 350ms p95 latency and < 1% error rate.",
    code: `import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 50 },
    { duration: '3m', target: 150 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<350', 'p(99)<700'],
  },
};

export default function () {
  const res = http.get('https://your-app.example.com/api/pulse');
  check(res, { 'status is 200': (r) => r.status === 200 });
  sleep(1);
}`,
  },
  {
    id: "jmeter-cli-report",
    category: "JMeter",
    title: "JMeter Non-GUI Run + HTML Dashboard",
    description: "Standard CI command for clean load execution without GUI overhead.",
    code: `jmeter -n -t tests/perf/checkout_load.jmx \\
  -Jthreads=200 -Jrampup=60 -Jduration=300 \\
  -l results/run.jtl -e -o results/dashboard`,
  },
  {
    id: "ai-rag-eval",
    category: "AI in QA",
    title: "LLM & RAG Faithfulness Smoke Assertion",
    description: "Automated quality gate checking citations, latency, and hallucination risk.",
    code: `import { generateText } from 'ai';
import { expect, test } from '@playwright/test';

test('RAG response stays grounded in retrieved vault context', async () => {
  const context = 'Rohit Sharma led India to the 2024 T20 World Cup title.';
  const question = 'Which ICC trophy did Rohit win in 2024?';
  const start = Date.now();
  const { text } = await generateText({
    model: 'google/gemini-3.5-flash-lite',
    prompt: \`Answer strictly from context.\nContext: \${context}\nQ: \${question}\`,
  });
  expect(Date.now() - start).toBeLessThan(4000);
  expect(text.toLowerCase()).toContain('t20 world cup');
});`,
  },
  {
    id: "ai-flaky-triage",
    category: "AI in QA",
    title: "AI Flaky Test & Locator Triage Prompt",
    description: "Paste Playwright trace error into AI Lab to get root cause & stable locator.",
    code: `Analyze this Playwright failure trace and categorize as:
1) Timing/race condition (missing web-first assertion)
2) Brittle CSS/XPath selector (suggest getByRole / getByTestId)
3) Backend/API flakiness or test-data collision

Output a minimal diff fix plus a 1-line CI prevention rule.`,
  },
];

export function QaSnippetsDrawer({
  onInsertToStudio,
}: {
  onInsertToStudio: (title: string, content: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<string>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible =
    filter === "All"
      ? QA_SNIPPETS
      : QA_SNIPPETS.filter((s) => s.category === filter);

  async function handleCopy(snippet: SnippetTemplate) {
    await navigator.clipboard.writeText(snippet.code);
    setCopiedId(snippet.id);
    toast.success("Snippet copied!");
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="surface-elevated inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold text-emerald-400 transition hover:border-emerald-400/40"
      >
        <Code2 className="h-4 w-4" />
        QA &amp; Perf Snippets
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  4+ Yrs QA Automation · Performance · AI in QA
                </p>
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  Quick-Copy Engineering Snippets
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 flex flex-wrap gap-1.5">
              {["All", "Playwright", "k6", "JMeter", "AI in QA"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition",
                    filter === cat
                      ? "border-amber-400 bg-amber-400 text-zinc-950"
                      : "surface-elevated text-[var(--text-secondary)]"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {visible.map((s) => (
                <div
                  key={s.id}
                  className="surface-elevated rounded-2xl p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        {s.category}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                        {s.title}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        {s.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(s)}
                        className="surface-card inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)]"
                      >
                        {copiedId === s.id ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === s.id ? "Copied" : "Copy"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onInsertToStudio(
                            s.title,
                            `${s.description}\n\n\`\`\`\n${s.code}\n\`\`\``
                          );
                          setOpen(false);
                          toast.success("Loaded into Studio composer!");
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-zinc-950"
                      >
                        <Sparkles className="h-3 w-3" />
                        Use in Post
                      </button>
                    </div>
                  </div>
                  <pre className="mt-3 overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                    <code>{s.code}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
