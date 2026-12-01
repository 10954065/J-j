import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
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
    default: "Jay Jordans Apartments — Private hillside residence in Aburi, Ghana",
    template: "%s · Jay Jordans Apartments, Aburi",
  },
  description:
    "A contemporary hillside residence in Aburi, Ghana, with a private pool, Jacuzzi and en-suite bedrooms opened for your party. Book directly with our team.",
  applicationName: "Jay Jordans Apartments",
  openGraph: {
    type: "website",
    siteName: "Jay Jordans Apartments",
    locale: "en_GH",
    images: [{ url: "/media/property/cover-1.jpg", width: 1920, height: 1080, alt: "Jay Jordans Apartments lit at night in Aburi" }],
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#faf8f3",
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
