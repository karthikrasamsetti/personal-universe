export const DEFAULT_CHAT_MODEL = "google/gemini-3.5-flash";
export const FAST_MODEL = "google/gemini-3.5-flash-lite";

export const AVAILABLE_MODELS = [
  {
    id: "google/gemini-3.5-flash",
    label: "Gemini 3.5 Flash",
    tier: "Free Tier · Reasoning & Agents",
  },
  {
    id: "google/gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash Lite",
    tier: "Free Tier · Ultra Fast",
  },
  {
    id: "google/gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    tier: "AI Gateway",
  },
  {
    id: "anthropic/claude-sonnet-5.5",
    label: "Claude Sonnet 5.5",
    tier: "AI Gateway",
  },
  {
    id: "openai/gpt-6-astra",
    label: "GPT-6 Astra",
    tier: "AI Gateway",
  },
] as const;
