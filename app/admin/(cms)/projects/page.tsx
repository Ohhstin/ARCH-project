import { ProjectsList } from "@/components/admin/editors/projects-editor";
import { getProjects } from "@/lib/cms-data";

export const metadata = { title: "Projects" };

export default async function Page() {
  return <ProjectsList initial={await getProjects()} />;
}
