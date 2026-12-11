import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pet'Match",
  description: "Trouver la bonne famille, pas juste une famille.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
