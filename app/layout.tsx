import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "DentScope | Clinical Intelligence for Dentistry",
  description: "Connect the patient conversation, dental imaging and clinical documentation in one clinical workspace."
};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en-US"><body>{children}</body></html>;
}