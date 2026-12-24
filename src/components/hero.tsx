import { ProfessorImage } from "@/components/professor-image";
import HeroCarousel from "@/components/HeroCarousel";
import Link from "next/link";

export function Hero({ showDashboard = false }: { showDashboard?: boolean }) {
  return (
    <section className="hero-section" aria-label="Learn with PunjabSkillUp">
      <div className="hero-container">
        <div className="hero-screen">
          <HeroCarousel />
        </div>

        <div className="hero-mobile-copy">
          <p>
            Practical video courses from experienced instructors.
          </p>
          <div className="hero-actions">
            <Link className="hero-cta" href="/explore">Explore courses</Link>
            <span>Free to join</span>
          </div>
          {showDashboard && <Link className="hero-dashboard-link hero-dashboard-link-mobile" href="/dashboard">Go to dashboard</Link>}
        </div>

        {showDashboard && <Link className="hero-dashboard-link hero-dashboard-link-desktop" href="/dashboard">Go to dashboard</Link>}

        <ProfessorImage />
      </div>
    </section>
  );
}
