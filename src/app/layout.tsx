
import { SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono, Figtree } from "next/font/google";
import "./globals.css";
import { LayoutShell } from "./layout-shell";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "MK Volunteers (Musbat Kaam Volunteers): free notes, video lectures, quizzes and volunteer mentoring for students in classes 9 to 12 in Pakistan.";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: "MK Volunteers: free education for every student", template: "%s · MK Volunteers" },
  description,
  applicationName: "MK Volunteers Portal",
  keywords: ["MK Volunteers", "Musbat Kaam Volunteers", "free education", "class 9", "class 10", "class 11", "class 12", "notes", "lectures", "quizzes", "Pakistan"],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
  openGraph: {
    type: "website",
    siteName: "MK Volunteers",
    locale: "en_PK",
    url: "/",
    title: "MK Volunteers: free education for every student",
    description: "Notes, lectures, quizzes and mentoring for classes 9 to 12.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "MK Volunteers home page" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "MK Volunteers: free education for every student",
    description: "Notes, lectures, quizzes and mentoring for classes 9 to 12.",
    images: ["/og.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${SITE_URL}/#org`,
      name: "MK Volunteers",
      alternateName: "Musbat Kaam Volunteers",
      slogan: "Agent of Positive Change",
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/Mkv_Logo.png`,
      address: { "@type": "PostalAddress", addressCountry: "PK" },
    },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: "MK Volunteers", publisher: { "@id": `${SITE_URL}/#org` } },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className={`${figtree.variable} antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <LayoutShell>{children}</LayoutShell>
      </body>
    </html>
  );
}