import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthExperienceProvider } from "./components/auth/AuthModalProvider";
import { ClientBootstrap } from "./components/ClientBootstrap";
import { Footer } from "./components/Footer";
import { Header, HeaderSkeleton } from "./components/Header";
import { SessionProvider } from "./components/providers/SessionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "UPSC Practice Portal",
  description: "Structured learning, practice, and tests for UPSC preparation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col overflow-x-hidden bg-slate-50 antialiased text-slate-900">
        <SessionProvider>
          <AuthExperienceProvider>
            <ClientBootstrap />
            <Suspense fallback={<HeaderSkeleton />}>
              <Header />
            </Suspense>
            <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col">{children}</main>
            <Footer />
          </AuthExperienceProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
