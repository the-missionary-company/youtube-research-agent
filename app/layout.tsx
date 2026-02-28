import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "YouTube Research Agent",
  description: "AI-powered YouTube research — find the best videos without watching hours of content",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
        appearance={{
          variables: {
            colorBackground: "#18181b",
            colorInputBackground: "#27272a",
            colorText: "#f4f4f5",
            colorTextSecondary: "#a1a1aa",
            colorPrimary: "#7c3aed",
          },
        }}
      >
      <html lang="en">
        <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
