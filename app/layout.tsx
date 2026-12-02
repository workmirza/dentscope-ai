import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "DentScope AI", description: "AI-assisted dental radiograph review prototype" };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}