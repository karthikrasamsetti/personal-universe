"use client";

import { useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoiceMicButton({
  onTranscript,
}: {
  onTranscript: (text: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  function toggleListening() {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      toast.info("Voice dictation works in Chrome, Edge, or Safari.");
      return;
    }

    const recognition = new Rec();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-IN";

    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const text = last?.[0]?.transcript?.trim();
      if (text) onTranscript(text);
    };

    recognition.onerror = () => {
      setListening(false);
      toast.error("Voice capture stopped");
    };

    recognition.onend = () => {
      setListening(false);
    };

    recRef.current = recognition;
    recognition.start();
    setListening(true);
    toast.success("Listening... speak your note!");
  }

  return (
    <button
      type="button"
      onClick={toggleListening}
      title={listening ? "Stop voice note" : "Dictate note by voice"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
        listening
          ? "border-rose-400 bg-rose-500/20 text-rose-300 animate-pulse"
          : "surface-elevated text-[var(--text-secondary)] hover:text-amber-400"
      )}
    >
      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
      {listening ? "Stop Mic" : "Voice Note"}
    </button>
  );
}
