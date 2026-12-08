import { ProfessorImage } from "@/components/professor-image";
import HeroCarousel from "@/components/HeroCarousel";
import Link from "next/link";

export function Hero() {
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
        </div>

        <ProfessorImage />
      </div>
    </section>
  );
}
