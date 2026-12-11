import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";

export function AppShell({
  children,
  brand,
}: {
  children: React.ReactNode;
  brand: string;
}) {
  return (
    <div className="overflow-hidden">
      <SidebarProvider className="relative h-svh">
        <AppSidebar brand={brand} />
        <SidebarInset className="md:peer-data-[variant=inset]:ml-0">
          <AppHeader />
          <div className="flex flex-1 flex-col overflow-y-auto">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 pb-24 md:p-8">{children}</div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
