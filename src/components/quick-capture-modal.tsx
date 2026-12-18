"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Send, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { VoiceMicButton } from "@/components/voice-mic-button";

export function QuickCaptureModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<
    "smart-voice" | "learning" | "note" | "teaching" | "improvement" | "reaction"
  >("smart-voice");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    try {
      if (postType === "smart-voice") {
        const res = await fetch("/api/tracker", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "voice-smart", transcript: content }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error ?? "Could not split & save");
          return;
        }
        const savedParts: string[] = [];
        if (data.savedHealth) savedParts.push("Weight/Fitness");
        if (data.savedExpenses?.length) savedParts.push("Budget/Spend");
        if (data.savedPost) savedParts.push("Note");
        toast.success(
          savedParts.length
            ? `Smart Saved: ${savedParts.join(" + ")}`
            : "Captured!"
        );
      } else {
        const res = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, postType }),
        });
        if (!res.ok) {
          toast.error("Could not save note");
          return;
        }
        toast.success("Captured into your Personal Universe!");
      }
      setTitle("");
      setContent("");
      onClose();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-lg rounded-t-3xl p-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Speak or Capture Anything
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["smart-voice", "Smart Split (Weight + ₹ + Note)"],
                ["learning", "New Learning"],
                ["note", "Quick Note"],
                ["teaching", "To Teach"],
                ["improvement", "Improvement"],
                ["reaction", "Match/Movie"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPostType(id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] font-semibold transition",
                  postType === id
                    ? "border-amber-400 bg-amber-500/20 text-amber-300"
                    : "border-[var(--border-hairline)] text-[var(--text-secondary)]"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {postType !== "smart-voice" && (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline (optional)"
              className="surface-elevated w-full rounded-2xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          )}

          <textarea
            rows={4}
            required
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              postType === "smart-voice"
                ? 'Tap Mic & speak: "Weight 74.2 kg, walked 8k steps, spent 220 on lunch, learned k6 thresholds"'
                : "Drop a thought, learning, match reaction, or Kakinada idea..."
            }
            className="surface-elevated w-full rounded-2xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />

          <div className="flex items-center justify-between gap-2">
            <VoiceMicButton
              onTranscript={(text) =>
                setContent((prev) => (prev ? `${prev} ${text}` : text))
              }
            />
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {postType === "smart-voice" ? "Smart Split & Save" : "Save to Universe"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
