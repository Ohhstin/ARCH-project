import type { Metadata } from "next";
import "./admin.css";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: { default: "Content studio", template: "%s — Content studio" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Dialogs and menus open at z-50 in <body>, so the CMS itself must stay below that.
  return (
    <div className="cms-root dark fixed inset-0 z-0 flex overflow-auto min-h-svh flex-1 flex-col bg-background text-foreground [color-scheme:dark]">
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  );
}
