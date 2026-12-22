import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScrapMate AI — Turn your scrap into value",
  description: "Identify recyclable materials, explore indicative sample prices, and learn how to prepare a listing.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className="h-full antialiased"><body className="min-h-full">{children}</body></html>;
}
