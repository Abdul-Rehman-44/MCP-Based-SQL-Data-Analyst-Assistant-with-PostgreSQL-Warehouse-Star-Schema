import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "Retail Data Analyst | MCP & PostgreSQL",
    template: "%s | Retail Data Analyst",
  },
  description:
    "GEN-AI Assignment 3 — governed natural-language analytics on a Kimball retail warehouse: semantic SQL, read-only execution, charts, and evaluation.",
  keywords: [
    "retail analytics",
    "PostgreSQL",
    "MCP",
    "FastAPI",
    "Next.js",
    "semantic layer",
    "text-to-SQL",
    "data warehouse",
  ],
  authors: [
    { name: "Abdul Rehman" },
    { name: "Faiq Fawad" },
    { name: "Eman Sarfraz" },
    { name: "Ahmad Yasin" },
  ],
  creator: "Team Retail Analyst (Assignment 3)",
  openGraph: {
    title: "Retail Data Analyst",
    description:
      "Natural-language analytics on a retail data warehouse with governed SQL, charts, and AI explanations.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
