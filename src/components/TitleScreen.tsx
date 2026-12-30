interface TitleScreenProps {
  hasSave: boolean;
  onStart: () => void;
  onContinue: () => void;
}

export function TitleScreen({ hasSave, onStart, onContinue }: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Measured calm top-left scrim so title lockup reads effortlessly over sky */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(125deg, rgba(18, 22, 16, 0.72) 0%, rgba(18, 22, 16, 0.34) 42%, rgba(18, 22, 16, 0.08) 72%, rgba(18, 22, 16, 0.38) 100%)',
        }}
      />

      <div className="relative z-10 flex-1 flex flex-col justify-center px-8 sm:px-14 lg:px-20 max-w-2xl">
        {/* Custom inline SVG emblem inspired by Bastar terracotta & paddy crest */}
        <div className="mb-5">
          <svg viewBox="0 0 360 56" className="w-[260px] sm:w-[320px] h-auto" aria-hidden="true">
            <g fill="none" stroke="#e8b86d" strokeWidth="1.5" strokeLinecap="round">
              <path d="M2 28 H92" opacity="0.65" />
              <path d="M126 28 H216" opacity="0.65" />
              <path d="M109 10 C102 18, 102 36, 109 44 C116 36, 116 18, 109 10 Z" fill="#d99438" fillOpacity="0.22" />
              <path d="M109 14 L109 42" />
              <path d="M109 22 L101 18 M109 28 L100 26 M109 22 L117 18 M109 28 L118 26" />
              <circle cx="109" cy="10" r="2.2" fill="#e8b86d" />
            </g>
            <text
              x="230"
              y="32"
              fill="#f3e2c2"
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontSize="11"
              letterSpacing="3.2"
              fontWeight="600"
            >
              INDIA · 3D
            </text>
          </svg>
        </div>

        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-[#faf3e4] leading-[1.02] hud-text-shadow">
          Chhattisgarh
        </h1>
        <p className="mt-2 font-display text-xl sm:text-2xl text-[#ecd19e] tracking-wide hud-text-shadow">
          The Real Village Life
        </p>

        <p className="mt-4 text-sm sm:text-base text-[#e6dfd1] max-w-md leading-relaxed hud-text-shadow">
          Walk and drive across Rajnandgaon villages, Bastar Sal forests, Chitrakote and Tirathgarh waterfalls, Sirpur brick temples, and Raipur city.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="px-7 py-3.5 rounded-lg bg-[#d98c2b] hover:bg-[#c57a1d] active:scale-[0.99] text-[#1a140d] font-semibold text-base tracking-wide transition-colors cursor-pointer shadow-lg"
          >
            Enter Village
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onContinue();
              }}
              className="px-6 py-3.5 rounded-lg hud-surface hover:bg-[#332a1f] text-[#f5e7cb] font-medium text-sm tracking-wide transition-colors cursor-pointer"
            >
              Continue Saved Life
            </button>
          )}
        </div>
      </div>

      {/* Single flat borderless control hint line in the bottom safe margin */}
      <div className="relative z-10 px-8 sm:px-14 lg:px-20 pb-6 text-xs sm:text-[13px] text-[#e8dfce]/90 hud-text-shadow">
        <span>WASD Move</span>
        <span className="mx-2 opacity-50">·</span>
        <span>Shift Run / Brake</span>
        <span className="mx-2 opacity-50">·</span>
        <span>F Enter Vehicle</span>
        <span className="mx-2 opacity-50">·</span>
        <span>E Interact</span>
        <span className="mx-2 opacity-50">·</span>
        <span>V Camera</span>
        <span className="mx-2 opacity-50">·</span>
        <span>M Map</span>
      </div>
    </div>
  );
}
