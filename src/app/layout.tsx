import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  Instrument_Serif,
  Geist_Mono,
} from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Personal Universe — Editorial AI OS & Second Brain",
  description:
    "Private AI-powered command center for Cricket, Kabaddi, Football, Tollywood, Janasena, Kakinada local radar, HD galleries, daily habits, teaching notes, and your personal journey.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Universe",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="obsidian"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster
          richColors
          position="top-center"
          swipeDirections={["top", "left", "right"]}
          mobileOffset={{ top: 12 }}
          offset={{ top: 16 }}
        />
      </body>
    </html>
  );
}
