import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cognitive OS Debugger",
  description: "Terminal-style chatbot application designed to analyze user rants and map Jungian Cognitive Functions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col relative selection:bg-green selection:text-background crt-bloom">
        <div className="scanline" />
        {children}
      </body>
    </html>
  );
}
