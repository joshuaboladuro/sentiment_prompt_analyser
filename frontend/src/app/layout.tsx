import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { SHOW_STALLED_NOTICE_SCRIPT } from "@/components/stalledNotice";
import { APPLY_THEME_SCRIPT } from "@/components/theme";
import "./globals.css";

const bodyFont = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body" });

const TITLE = "Sentiment Prompt Analyser";
const DESCRIPTION =
  "See how positive, neutral and negative any message reads, with exact percentages from a small model that runs in your browser.";

export const metadata: Metadata = {
  metadataBase: new URL("https://sentiment.joshuaboladuro.com"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={bodyFont.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPLY_THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SHOW_STALLED_NOTICE_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
