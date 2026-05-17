import { HomeHero } from "../components/home/HomeHero";
import { SubjectDashboard } from "../components/SubjectDashboard";
import { SubjectTabs } from "../components/SubjectTabs";

export function HomeIntro() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:gap-8 md:py-10">
      <HomeHero />
      <SubjectTabs />
      <SubjectDashboard />
    </div>
  );
}
