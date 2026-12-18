import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ANT Cargo", template: "%s · ANT Cargo" },
  description: "Sistem operasional ANT Cargo",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#16161a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
