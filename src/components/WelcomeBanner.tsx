import { useId } from "react";

export default function WelcomeBanner() {
  const gid = useId().replace(/:/g, "");

  return (
    <section
      aria-labelledby="welcome-title"
      className="welcome-banner relative min-h-[100px] overflow-hidden rounded-[20px] px-5 py-5 md:min-h-[176px] md:rounded-[24px] md:px-11 md:py-10"
    >
      {/* One continuous path keeps the stroke consistent where its segments meet. */}
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 330 160"
        preserveAspectRatio="xMaxYMid meet"
        className="pointer-events-none absolute -right-1.5 bottom-0 h-[80%] w-[60%] md:right-0 md:top-0 md:bottom-auto md:h-full md:w-[45%]"
      >
        <defs>
          <linearGradient
            id={gid}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="150"
            x2="300"
            y2="20"
          >
            <stop offset="0" stopColor="#E11D2E" stopOpacity="0.05" />
            <stop offset="1" stopColor="#E11D2E" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <path
          className="welcome-arrow"
          pathLength={1}
          d="M0 150 L100 92 L190 130 L300 20 M240 20 H300 V80"
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <h2
        id="welcome-title"
        className="relative whitespace-normal font-[family-name:var(--font-space-grotesk)] text-[22px] font-bold leading-tight tracking-[-0.01em] text-white md:text-4xl"
      >
        Welcome to PunjabSkillUp
      </h2>
      <p className="relative mt-1.5 text-sm text-[#B4B4C0] md:mt-2.5 md:text-[17px]">
        Your learning starts here.
      </p>
    </section>
  );
}
