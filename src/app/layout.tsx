import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Jay Jordans Apartments — Private Villa with Pool in Aburi, Ghana",
    template: "%s · Jay Jordans Apartments, Aburi",
  },
  description:
    "A private villa and apartments in Aburi, Ghana: en-suite bedrooms, a pool and Jacuzzi, two kitchens and 24-hour security in the cool hills above Accra. Book directly with our team.",
  applicationName: "Jay Jordans Apartments",
  keywords: [
    "villa in Aburi",
    "apartments in Aburi",
    "Aburi accommodation",
    "Aburi villa with pool",
    "holiday home Aburi",
    "short stay Aburi",
    "private villa Ghana",
    "Eastern Region Ghana accommodation",
    "weekend getaway near Accra",
  ],
  // The share image comes from app/opengraph-image.jpg, so every page previews with the branded card.
  openGraph: {
    type: "website",
    siteName: "Jay Jordans Apartments",
    locale: "en_GH",
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  // Set GOOGLE_SITE_VERIFICATION / BING_SITE_VERIFICATION to the codes Search Console and Bing Webmaster Tools give you.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
};

export const viewport: Viewport = {
  themeColor: "#f2efe7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${cormorant.variable} ${manrope.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
