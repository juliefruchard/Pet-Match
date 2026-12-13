import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import "./globals.css";
import PwaRegister from "./pwa-register";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pet'Match",
  description: "Trouver la bonne famille, pas juste une famille.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Pet'Match",
  },
};

export const viewport: Viewport = {
  themeColor: "#B4532F",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${nunito.variable} h-full antialiased`}>
      <body className="min-h-full">
        <a className="skip-link" href="#main-content">Aller au contenu principal</a>
        <div id="main-content">{children}</div>
        <PwaRegister />
      </body>
    </html>
  );
}
