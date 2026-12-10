interface FieldPlaceholderProps {
  formation: string;
  situation: string;
}

export function FieldPlaceholder({ formation, situation }: FieldPlaceholderProps) {
  const f = formation.toLowerCase();
  const isHo = f.includes('ho');
  const isSide = f.includes('side');
  const isSplit = f.includes('split');
  const isCup = f.includes('cup') || situation === 'Defense';

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-emerald-950/90">
      <svg
        viewBox="0 0 400 210"
        className="w-full h-auto block"
        role="img"
        aria-label={`${formation} field formation diagram placeholder`}
      >
        {/* Turf */}
        <rect width="400" height="210" fill="#065f46" />
        {/* Endzones */}
        <rect x="0" y="0" width="58" height="210" fill="#047857" opacity="0.7" />
        <rect x="342" y="0" width="58" height="210" fill="#047857" opacity="0.7" />
        {/* Yard & Endzone lines */}
        <line x1="58" y1="0" x2="58" y2="210" stroke="#ecfdf5" strokeWidth="2" opacity="0.85" />
        <line x1="342" y1="0" x2="342" y2="210" stroke="#ecfdf5" strokeWidth="2" opacity="0.85" />
        <line x1="200" y1="0" x2="200" y2="210" stroke="#ecfdf5" strokeWidth="1" strokeDasharray="4 4" opacity="0.35" />
        {/* Brick marks */}
        <path d="M108 100 L118 110 M118 100 L108 110" stroke="#ecfdf5" strokeWidth="1.5" opacity="0.7" />
        <path d="M282 100 L292 110 M292 100 L282 110" stroke="#ecfdf5" strokeWidth="1.5" opacity="0.7" />

        {/* Direction label */}
        <text x="29" y="108" fill="#d1fae5" fontSize="9" fontWeight="700" textAnchor="middle" transform="rotate(-90 29 108)">
          DEFEND
        </text>
        <text x="371" y="108" fill="#d1fae5" fontSize="9" fontWeight="700" textAnchor="middle" transform="rotate(90 371 108)">
          ATTACK ENDZONE
        </text>

        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fb923c" />
          </marker>
        </defs>

        {isHo && (
          <g>
            {/* 3 Handlers */}
            <circle cx="95" cy="52" r="7" fill="#ffffff" stroke="#ea580c" strokeWidth="2.5" />
            <circle cx="90" cy="105" r="7" fill="#fb923c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="95" cy="158" r="7" fill="#ffffff" stroke="#ea580c" strokeWidth="2.5" />
            {/* 4 Cutters horizontal */}
            <circle cx="195" cy="34" r="6.5" fill="#ffffff" />
            <circle cx="195" cy="80" r="6.5" fill="#ffffff" />
            <circle cx="195" cy="130" r="6.5" fill="#ffffff" />
            <circle cx="195" cy="176" r="6.5" fill="#ffffff" />
            {/* Cut arrows */}
            <path d="M202 80 Q235 65 255 95" fill="none" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
            <path d="M190 130 Q155 120 132 105" fill="none" stroke="#fb923c" strokeWidth="2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
          </g>
        )}

        {isSide && (
          <g>
            {/* Handlers */}
            <circle cx="240" cy="150" r="7" fill="#fb923c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="225" cy="95" r="7" fill="#ffffff" stroke="#ea580c" strokeWidth="2.5" />
            {/* Side stack on far sideline */}
            <circle cx="275" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="295" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="315" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="335" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="352" cy="32" r="6.5" fill="#ffffff" />
            {/* Endzone iso arrow */}
            <path d="M275 40 Q310 105 358 138" fill="none" stroke="#fb923c" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
          </g>
        )}

        {isSplit && (
          <g>
            {/* Handlers */}
            <circle cx="95" cy="90" r="7" fill="#fb923c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="95" cy="138" r="7" fill="#ffffff" stroke="#ea580c" strokeWidth="2.5" />
            {/* 3-2 Split */}
            <circle cx="195" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="225" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="255" cy="32" r="6.5" fill="#ffffff" />
            <circle cx="205" cy="176" r="6.5" fill="#ffffff" />
            <circle cx="238" cy="176" r="6.5" fill="#ffffff" />
            <path d="M195 40 Q215 98 175 112" fill="none" stroke="#fb923c" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
            <path d="M238 168 Q275 130 315 142" fill="none" stroke="#fb923c" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
          </g>
        )}

        {isCup && (
          <g>
            {/* Thrower */}
            <circle cx="110" cy="145" r="7" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
            {/* 3-person Cup */}
            <circle cx="136" cy="118" r="7" fill="#ea580c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="144" cy="145" r="7" fill="#ea580c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="136" cy="172" r="7" fill="#ea580c" stroke="#ffffff" strokeWidth="2" />
            {/* Mids / Wings / Deep */}
            <circle cx="208" cy="52" r="6.5" fill="#ea580c" />
            <circle cx="208" cy="105" r="6.5" fill="#ea580c" />
            <circle cx="208" cy="158" r="6.5" fill="#ea580c" />
            <circle cx="295" cy="105" r="6.5" fill="#ea580c" />
            <path d="M126 112 A42 42 0 0 1 126 178" fill="none" stroke="#fb923c" strokeWidth="2" strokeDasharray="3 3" />
          </g>
        )}

        {!isHo && !isSide && !isSplit && !isCup && (
          <g>
            {/* Vert Stack default */}
            <circle cx="95" cy="105" r="7" fill="#fb923c" stroke="#ffffff" strokeWidth="2" />
            <circle cx="90" cy="150" r="7" fill="#ffffff" stroke="#ea580c" strokeWidth="2.5" />
            <circle cx="170" cy="105" r="6.5" fill="#ffffff" />
            <circle cx="195" cy="105" r="6.5" fill="#ffffff" />
            <circle cx="220" cy="105" r="6.5" fill="#ffffff" />
            <circle cx="245" cy="105" r="6.5" fill="#ffffff" />
            <circle cx="270" cy="105" r="6.5" fill="#ffffff" />
            <path d="M170 98 Q185 52 140 62" fill="none" stroke="#fb923c" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
            <path d="M270 98 Q305 60 330 72" fill="none" stroke="#fb923c" strokeWidth="2.2" strokeDasharray="4 3" markerEnd="url(#arrow)" />
          </g>
        )}
      </svg>
      <div className="px-3 py-1.5 bg-emerald-950 text-emerald-200/90 text-[11px] flex items-center justify-between gap-2">
        <span className="font-semibold">{formation} Schematic</span>
        <span className="text-emerald-300/75 truncate">Drop custom image in public/diagrams/</span>
      </div>
    </div>
  );
}
