import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SavedProvider } from "@/components/SavedProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ConstellationBackdrop } from "@/components/ConstellationBackdrop";
import { ScrollProgressHud } from "@/components/ScrollProgressHud";
import { CursorSpotlight } from "@/components/CinematicMotion";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Achievable: resources worth your time",
    template: "%s · Achievable",
  },
  description:
    "Curated courses, cheat sheets, tools, and books for students and developers — free, freemium, and worth-it paid picks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col overflow-x-clip leading-normal">
        <AuthProvider>
          <ThemeProvider>
            <SavedProvider>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
              >
                Skip to content
              </a>
              <ConstellationBackdrop />
              <CursorSpotlight />
              <SiteHeader />
              <main id="main" className="relative z-10 flex-1">
                {children}
              </main>
              <div className="relative z-10">
                <SiteFooter />
              </div>
              <ScrollProgressHud />
            </SavedProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
