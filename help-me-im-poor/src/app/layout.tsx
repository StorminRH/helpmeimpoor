import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

// Use Inter font to match the dashboard mockup
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "help me I'm poor - Price Tracking Made Simple",
  description: "Track product prices and get alerts when they drop. Never miss a deal again.",
};

/**
 * Root layout component that wraps all pages in the application.
 * Provides the HTML structure, font loading, and authentication context.
 * 
 * Why this approach:
 * - NextAuth.js requires a SessionProvider to manage user sessions across the app
 * - Inter font matches our dashboard mockup design
 * - Dark/light theme classes applied at body level for consistent theming
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} font-sans antialiased bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 transition-colors duration-300`}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
