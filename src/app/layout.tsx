import type { Metadata } from "next";
import { Inter, Sora, Space_Grotesk } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-body" });
const sora = Sora({ subsets: ["latin"], variable: "--font-headline" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-label" });

export const metadata: Metadata = {
  title: "PulseReader",
  description: "Your personal RSS reader",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${sora.variable} ${spaceGrotesk.variable} ${inter.className}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
