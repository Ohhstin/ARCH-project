import type { Metadata } from "next";
import { Noto_Sans_Malayalam, Roboto } from "next/font/google";
import "./globals.css";
import { PageTransitionProvider } from "@/components/PageTransition";
import RefreshToSplash from "@/components/RefreshToSplash";
import { requestStudio } from "@/lib/request-studio";
import { studioNames } from "@/lib/studio";

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
});

// Only for studio Muttam's logo (മുറ്റം); applied with the .malayalam class.
const malayalam = Noto_Sans_Malayalam({
  variable: "--font-malayalam",
  subsets: ["malayalam"],
});

// Titles come from the Navbar, which follows client-side switches between studios.
export async function generateMetadata(): Promise<Metadata> {
  const name = studioNames[await requestStudio()];
  return { description: `Portfolio website for ${name}` };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${malayalam.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-white text-black" suppressHydrationWarning>
        <RefreshToSplash />
        <PageTransitionProvider>
          <div className="flex flex-1 flex-col">{children}</div>
        </PageTransitionProvider>
      </body>
    </html>
  );
}
