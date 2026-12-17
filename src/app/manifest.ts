import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Personal Universe",
    short_name: "Universe",
    description:
      "Private AI Command Center for Sports, Tollywood, Janasena, Kakinada Local Radar, Journey, and Second Brain.",
    start_url: "/pulse",
    display: "standalone",
    background_color: "#07090e",
    theme_color: "#07090e",
    icons: [
      {
        src: "/images/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
