import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Coy — Private Dating",
  description: "A privacy-first dating app where likes are only revealed when mutual.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-white antialiased">{children}</body>
    </html>
  );
}
