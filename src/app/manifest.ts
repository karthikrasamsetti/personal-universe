import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Personal Universe",
    short_name: "Universe",
    description:
      "Private Mobile-First AI OS for Sports, Tollywood, Janasena, Kakinada, Weight & Budget, and QA/AI Engineering.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#07090e",
    theme_color: "#07090e",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    share_target: {
      action: "/quick",
      method: "GET",
      params: {
        title: "title",
        text: "text",
        url: "url",
      },
    },
    shortcuts: [
      {
        name: "Quick Spend & Note",
        short_name: "Quick Log",
        description: "Instant 1-tap Spend ₹, Daily Note, or Voice Check-in",
        url: "/quick?tab=spend",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Quick Daily Note",
        short_name: "Daily Note",
        description: "Append a quick note or learning to today's Daily Stream",
        url: "/quick?tab=note",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "AI Second Brain",
        short_name: "AI Lab",
        description: "Chat with pgvector Second Brain & live RSS",
        url: "/ai",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "QA & Perf Jobs",
        short_name: "Jobs",
        description: "Check latest QA Automation & Performance roles",
        url: "/jobs",
        icons: [{ src: "/images/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
