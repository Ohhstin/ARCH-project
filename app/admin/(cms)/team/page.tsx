import { TeamEditor } from "@/components/admin/editors/team-editor";
import { getEmployees } from "@/lib/cms-data";

export const metadata = { title: "People" };

export default async function Page() {
  return <TeamEditor initial={await getEmployees()} />;
}
