import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RelicGT Control & Analytics",
  description: "Server operations, RPG economy analytics, items.dat studio, and live configuration.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f5f5f5] text-[#202020]">{children}</body>
    </html>
  );
}
