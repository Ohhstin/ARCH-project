import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import SplashScreen from "@/components/SplashScreen";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "END Design Labs",
  description: "Portfolio website for END Design Labs",
};

import PageTransition from "@/components/PageTransition";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-white text-black" suppressHydrationWarning>
        <SplashScreen />
        <PageTransition>
          {children}
        </PageTransition>
      </body>
    </html>
  );
}
