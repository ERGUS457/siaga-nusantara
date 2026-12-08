import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiagaNusantara — Pantau Kebencanaan Indonesia Real-Time",
  description:
    "Portal publik pemantauan gempa BMKG real-time, peta survei kebencanaan, laporan warga, status keselamatan keluarga, dan titik evakuasi seluruh Indonesia.",
  keywords: [
    "BMKG",
    "gempa bumi",
    "bencana Indonesia",
    "evakuasi",
    "peringatan dini",
    "SiagaNusantara",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3eee4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@600&family=Red+Hat+Mono:wght@400;500&family=Red+Hat+Text:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
