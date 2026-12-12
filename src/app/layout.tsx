import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Shanmukh Chavvakula", template: "%s | Shanmukh Chavvakula" },
  description: "Cybersecurity student at Kennesaw State University. I build products and then try to break them.",
  openGraph: {
    type: "website",
    title: "Shanmukh Chavvakula",
    description: "Cybersecurity student at Kennesaw State University. I build products and then try to break them.",
    siteName: "Shanmukh Chavvakula",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        {children}
      </body>
    </html>
  );
}
