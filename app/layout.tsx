import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ContactProvider } from "@/components/ContactContext";
import "./globals.css";
export const metadata: Metadata = {
  title: "Khurak · Medicine cards",
  description:
    "Voice-guided medicine package identification for fictional pharmacy handoffs.",
  icons: { icon: "/khurak-mark.svg" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#134b43" };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="hi">
      <body>
        <a className="skip" href="#main">
          मुख्य सामग्री पर जाएँ
        </a>
        <ContactProvider>{children}</ContactProvider>
      </body>
    </html>
  );
}
