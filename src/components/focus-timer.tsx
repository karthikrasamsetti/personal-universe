"use client";

import { useEffect, useState } from "react";
import { Timer, Play, Pause, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export function FocusTimer() {
  const [minutes, setMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          toast.success("Focus session complete! Log your learning in Studio.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  function switchPreset(m: number) {
    setRunning(false);
    setMinutes(m);
    setSecondsLeft(m * 60);
  }

  return (
    <div className="surface-elevated hidden items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] xl:flex">
      <Timer className="h-3.5 w-3.5 text-amber-400" />
      <span className="font-mono font-bold text-[var(--text-primary)]">
        {mins}:{secs}
      </span>
      <button
        type="button"
        onClick={() => setRunning(!running)}
        title={running ? "Pause focus timer" : "Start focus timer"}
        className="rounded p-0.5 text-[var(--text-secondary)] hover:text-amber-400"
      >
        {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
      </button>
      <button
        type="button"
        onClick={() => switchPreset(minutes === 25 ? 15 : 25)}
        title="Reset / Toggle 25m or 15m"
        className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <RotateCcw className="h-3 w-3" />
      </button>
    </div>
  );
}
