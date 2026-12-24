import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";
import { PwaSetup } from "@/components/PwaSetup";
import { Snow } from "@/components/Snow";

export const metadata: Metadata = {
  title: "Rabisco!",
  description: "Desenhe, adivinhe e divirta-se com a família.",
  applicationName: "Rabisco!",
  appleWebApp: {
    capable: true,
    title: "Rabisco!",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  // No Android, o teclado encolhe a página em vez de cobrir o campo de palpite.
  interactiveWidget: "resizes-content",
  themeColor: "#150d38",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">
        <PwaSetup />
        <Snow />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
