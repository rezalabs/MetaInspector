import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import ErrorBoundary from "@/components/error-boundary";

const bodyFont = DM_Sans({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-dm-sans",
});

const headingFont = Source_Serif_4({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-source-serif",
});

export const metadata: Metadata = {
  title: "MetaInspector: Meta Tag Debugger & Preview",
  description:
    "Debug and preview Open Graph and Twitter Card meta tags. " +
    "See how your links appear on Facebook, Twitter, LinkedIn, " +
    "Discord, and Slack, all in one place.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${headingFont.variable}`}
    >
      <body>
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}
