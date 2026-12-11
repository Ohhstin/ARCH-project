import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./admin.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Content studio", template: "%s — Content studio" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${geist.variable} cms-root dark fixed inset-0 z-[10000] flex overflow-auto min-h-svh flex-1 flex-col bg-background font-admin text-foreground [color-scheme:dark]`}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  );
}
