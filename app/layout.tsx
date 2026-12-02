import "./globals.css";
import "react-advanced-odontogram/style.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "DentScope | Clinical Intelligence",
  description: "An encounter-centric clinical intelligence workspace for dental teams."
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en-US"><body>{children}</body></html>;
}