import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GhostLogic Blackbox",
  description:
    "Forensic capture for AI-agent coding sessions. Sign in to mint scoped agent keys and view your audit chain.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
