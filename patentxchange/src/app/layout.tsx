import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PatentXchange — Patent Marketplace",
  description:
    "Buy, sell, and license patents. AI-powered valuations, secure escrow, and a marketplace built for inventors and buyers.",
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
