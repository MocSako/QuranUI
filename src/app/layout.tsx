import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Gentium_Book_Plus, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-ui" });
const amiriQuran = Amiri_Quran({ subsets: ["arabic"], weight: "400", variable: "--font-mushaf" });
const gentium = Gentium_Book_Plus({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--font-latin" });

const description = "A Quran that rests on a wooden rehal and turns like paper.";

export const metadata: Metadata = {
  title: "Rehal",
  description,
  icons: {
    icon: [
      { url: "/favicon-light.svg", type: "image/svg+xml", media: "(prefers-color-scheme: light)" },
      { url: "/favicon-dark.svg", type: "image/svg+xml", media: "(prefers-color-scheme: dark)" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Rehal",
    description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rehal",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0e0d0c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${amiriQuran.variable} ${gentium.variable}`}>
      <head>
        <meta property="og:image" content="/opengraph-image.png" />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Rehal" />
        <meta name="twitter:image" content="/opengraph-image.png" />
      </head>
      <body>{children}</body>
    </html>
  );
}
