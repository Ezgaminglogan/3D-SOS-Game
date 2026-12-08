import type { Metadata, Viewport } from "next";
import { Archivo_Black, Space_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], variable: "--font-archivo" });
const spaceMono = Space_Mono({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-space-mono" });

export const metadata: Metadata = {
  title: "3D-SOS Game",
  description: "The classic Philippine pen-and-paper grid game SOS, in chunky 3D.",
};
export const viewport: Viewport = { themeColor: "#111111", viewportFit: "cover" };

// Applies the saved theme before first paint (avoids a light flash for dark-mode players).
const themeBoot = `try{var t=JSON.parse(localStorage.getItem("sos.theme"));document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className={`${archivo.variable} ${spaceMono.variable}`}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
