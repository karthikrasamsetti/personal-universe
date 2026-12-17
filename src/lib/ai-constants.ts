export const DEFAULT_CHAT_MODEL = "google/gemini-4-hydrogen";
export const FAST_MODEL = "google/gemini-4-neon-fast";

export const AVAILABLE_MODELS = [
  {
    id: "google/gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    tier: "Reasoning & Agents",
  },
  {
    id: "google/gemini-4-neon-fast",
    label: "Gemini 4 Neon Fast",
    tier: "Fast & Light",
  },
  {
    id: "anthropic/claude-sonnet-5.5",
    label: "Claude Sonnet 5.5",
    tier: "Editorial & Code",
  },
  {
    id: "openai/gpt-6.3-astra",
    label: "GPT-6.3 Astra",
    tier: "Deep Synthesis",
  },
] as const;
