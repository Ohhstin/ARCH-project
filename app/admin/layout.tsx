import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CMS — END Design Labs",
  description: "Content management system for END Design Labs",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
