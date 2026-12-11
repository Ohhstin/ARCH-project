import { ProjectEditor } from "@/components/admin/editors/projects-editor";
import { getProjects } from "@/lib/cms-data";

export const metadata = { title: "Edit project" };

export default async function Page({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  // key resets editor state when switching between projects.
  return <ProjectEditor key={id} all={await getProjects()} id={id} />;
}
