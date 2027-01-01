import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SavedProvider } from "@/components/SavedProvider";
import { HiddenItemsProvider } from "@/components/HiddenItemsProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { AuthGate } from "@/components/AuthGate";
import { AppShell } from "@/components/AppShell";
import { SiteFooter } from "@/components/SiteFooter";
import { ScrollProgressHud } from "@/components/ScrollProgressHud";
import { StudyTimer } from "@/components/StudyTimer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.VERCEL === "1"
        ? "https://campushivee.vercel.app"
        : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CampusHive: resources worth your time",
    template: "%s · CampusHive",
  },
  description:
    "Curated courses, cheat sheets, tools, and books for students and developers — free, freemium, and worth-it paid picks.",
  openGraph: {
    type: "website",
    siteName: "CampusHive",
    title: "CampusHive: resources worth your time",
    description:
      "Curated courses, cheat sheets, tools, and books for students and developers — free, freemium, and worth-it paid picks.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "CampusHive: resources worth your time",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CampusHive: resources worth your time",
    description:
      "Curated courses, cheat sheets, tools, and books for students and developers — free, freemium, and worth-it paid picks.",
    images: ["/opengraph-image"],
  },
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
      className={`${geistSans.variable} ${geistMono.variable} h-full overflow-x-clip antialiased`}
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
              <HiddenItemsProvider>
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
              >
                Skip to content
              </a>
              <AppShell footer={<SiteFooter />}>
                <AuthGate>{children}</AuthGate>
              </AppShell>
              <StudyTimer />
              <ScrollProgressHud />
              </HiddenItemsProvider>
            </SavedProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
