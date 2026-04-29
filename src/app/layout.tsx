import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StudySync — AI-Powered Student Calendar",
  description:
    "Balance your studies and personal life with an AI-powered smart calendar",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className="bg-white text-gray-900 h-screen overflow-hidden"
        style={{
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
        }}
      >
        {children}
      </body>
    </html>
  );
}
