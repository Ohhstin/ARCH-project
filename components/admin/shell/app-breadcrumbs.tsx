import type { ReactNode } from "react";
import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export function AppBreadcrumbs({
  page,
  parentHref,
  sub,
}: {
  page?: { title: string; icon?: ReactNode } | null;
  parentHref?: string;
  sub?: string;
}) {
  if (!page?.title) return null;
  const label = (
    <span className="flex items-center gap-2 [&>svg]:size-3.5">
      {page.icon}
      {page.title}
    </span>
  );
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          {sub && parentHref ? (
            <BreadcrumbLink asChild><Link href={parentHref}>{label}</Link></BreadcrumbLink>
          ) : (
            <BreadcrumbPage>{label}</BreadcrumbPage>
          )}
        </BreadcrumbItem>
        {sub && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{sub}</BreadcrumbPage></BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
