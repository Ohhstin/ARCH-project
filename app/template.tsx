import { StudioProvider } from "@/components/studio-context";
import { requestStudio } from "@/lib/request-studio";

export default async function Template({ children }: { children: React.ReactNode }) {
  return <StudioProvider value={await requestStudio()}>{children}</StudioProvider>;
}
