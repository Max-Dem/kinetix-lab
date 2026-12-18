import type { Metadata, Viewport } from "next";
import "@fontsource-variable/syne";
import "@fontsource-variable/jetbrains-mono";
import "lenis/dist/lenis.css";
import "./globals.css";
import { Experience } from "@/components/experience";

export const metadata: Metadata = {
  title: { default: "KINETIX // LAB — Beyond the ordinary", template: "%s — KINETIX // LAB" },
  description: "Independent design and creative technology. Identities, digital experiences and procedural 3D worlds that refuse to blend in.",
  applicationName: "KINETIX LAB",
  openGraph: { title: "KINETIX // LAB", description: "Independent minds. Shared momentum. Design, digital experiences and procedural 3D.", type: "website", locale: "en_GB" },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#070709", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><Experience>{children}</Experience></body></html>;
}
