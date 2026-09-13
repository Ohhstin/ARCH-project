import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import TeamCarousel from "@/components/TeamCarousel";
import { getEmployees } from "@/lib/cms-data";

export const dynamic = "force-dynamic";

export default async function ServicePage() {
  const employees = await getEmployees();

  return (
    <>
      <Navbar />

      <main className="flex-1 flex flex-col">
        {/* ── 1. Team Section in Black Container ── */}
        <TeamCarousel employees={employees} />

        {/* ── 2. Experts Section Below Black Container ── */}
        <section className="w-full px-4 md:px-8 py-16 md:py-24">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-black leading-[1.1]">
            Our <span className="italic font-normal">Experts</span> are like No Other
          </h1>
        </section>
      </main>

      <CTASection />
    </>
  );
}
