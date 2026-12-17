import type { Metadata } from "next";
import { Noto_Sans_Malayalam, Roboto } from "next/font/google";
import "./globals.css";
import { PageTransitionProvider } from "@/components/PageTransition";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

// Only for Muttam's name (മുറ്റം); applied with the .malayalam class.
const malayalam = Noto_Sans_Malayalam({
  variable: "--font-malayalam",
  subsets: ["malayalam"],
});

export const metadata: Metadata = {
  title: "END Design Labs",
  description: "Portfolio website for END Design Labs",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${malayalam.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-white text-black" suppressHydrationWarning>
        <PageTransitionProvider>
          <div className="flex flex-1 flex-col">{children}</div>
        </PageTransitionProvider>
      </body>
    </html>
  );
}
