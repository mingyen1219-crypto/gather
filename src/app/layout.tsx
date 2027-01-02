import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SeasonalProvider } from "@/components/SeasonalBackground";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gather — Weekly Questions & Daily Moments with Friends",
  description:
    "Stay genuinely close with your favorite people through one thoughtful question every week and candid photos & messages from daily life.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full w-full max-w-full overflow-x-hidden text-[#0f172a] selection:bg-[#bfdbfe] selection:text-[#0f172a]">
        <LanguageProvider>
          <SeasonalProvider>{children}</SeasonalProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
