import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.brand}`,
    template: `%s — ${site.brand}`,
  },
  description: site.description,
  applicationName: site.brand,
  authors: [{ name: site.name, url: site.github }],
  creator: site.name,
  keywords: [
    "Nimeet Shah",
    "nimhq",
    "Podium",
    "Badgy",
    "DocTick",
    "Pepper",
    "Chrome extension",
    "developer tools",
    "open source",
    "portfolio",
  ],
  alternates: {
    canonical: "/",
    types: {
      "text/markdown": [
        {
          url: site.resume.markdown,
          title: `${site.name} — Resume (Markdown)`,
        },
      ],
    },
  },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.brand,
    title: `${site.name} — ${site.brand}`,
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    creator: "@nimeetshah",
    title: `${site.name} — ${site.brand}`,
    description: site.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#07080a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-canvas font-sans">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
