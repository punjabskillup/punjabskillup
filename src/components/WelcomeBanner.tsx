import { useId } from "react";

export default function WelcomeBanner() {
  const gid = useId().replace(/:/g, "");

  return (
    <section
      aria-labelledby="welcome-title"
      className="welcome-banner relative h-[100px] overflow-hidden rounded-[20px] bg-[#0B0B0F] px-5 py-[22px] md:h-[176px] md:rounded-[24px] md:px-11 md:py-10"
    >
      {/* One continuous path keeps the stroke consistent where its segments meet. */}
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 400 160"
        className="pointer-events-none absolute -right-1.5 bottom-0 h-[64%] w-[52%] md:right-0 md:top-0 md:bottom-auto md:h-full md:w-[45%]"
      >
        <defs>
          <linearGradient
            id={gid}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="150"
            x2="330"
            y2="30"
          >
            <stop offset="0" stopColor="#E11D2E" stopOpacity="0.05" />
            <stop offset="1" stopColor="#E11D2E" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <path
          className="welcome-arrow"
          pathLength={1}
          d="M0 150 L110 92 L180 126 L330 34 M276 32 H332 V86"
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth="16"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <h2
        id="welcome-title"
        className="relative font-[family-name:var(--font-space-grotesk)] text-[22px] font-bold leading-[1.15] tracking-[-0.01em] text-white md:text-4xl"
      >
        Welcome to PunjabSkillUp
      </h2>
      <p className="relative mt-1.5 text-sm text-[#B4B4C0] md:mt-2.5 md:text-[17px]">
        Your learning starts here.
      </p>
    </section>
  );
}
