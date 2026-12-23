import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: { default: "Karachi Pulse | City Overview", template: "%s | Karachi Pulse" },
  description:
    "Explore Karachi’s infrastructure projects, traffic and civic issues on an interactive demonstration map.",
};
export const viewport: Viewport = { themeColor: "#0b192c", width: "device-width", initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("kp-theme")==="light")document.documentElement.dataset.theme="light"}catch{}',
          }}
        />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
