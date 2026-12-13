import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import SplashScreen from "@/components/SplashScreen";
import { PageTransitionProvider } from "@/components/PageTransition";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "END Design Labs",
  description: "Portfolio website for END Design Labs",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-white text-black" suppressHydrationWarning>
        <SplashScreen />
        <PageTransitionProvider>
          <div className="flex flex-1 flex-col">{children}</div>
        </PageTransitionProvider>
      </body>
    </html>
  );
}
