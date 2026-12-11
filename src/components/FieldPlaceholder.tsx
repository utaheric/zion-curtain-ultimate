interface FieldPlaceholderProps {
  formation: string;
  situation: string;
}

function ChalkX({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round">
      <line x1={x - 5} y1={y - 5} x2={x + 5} y2={y + 5} />
      <line x1={x + 5} y1={y - 5} x2={x - 5} y2={y + 5} />
    </g>
  );
}

export function FieldPlaceholder({ formation, situation }: FieldPlaceholderProps) {
  const f = formation.toLowerCase();
  const isHo = f.includes('ho');
  const isSide = f.includes('side');
  const isSplit = f.includes('split');
  const isCup = f.includes('cup') || situation === 'Defense';

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-sm">
      <svg
        viewBox="0 0 400 210"
        className="w-full h-auto block"
        role="img"
        aria-label={`${formation} chalkboard formation diagram placeholder`}
      >
        <defs>
          <radialGradient id="chalk-bg" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0c1322" />
          </radialGradient>
          <marker id="chalk-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ccba1c" />
          </marker>
        </defs>

        {/* Matte Chalkboard */}
        <rect width="400" height="210" fill="url(#chalk-bg)" />
        {/* Endzone chalk lines */}
        <line x1="58" y1="0" x2="58" y2="210" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="6 2" opacity="0.8" />
        <line x1="342" y1="0" x2="342" y2="210" stroke="#e2e8f0" strokeWidth="2.5" strokeDasharray="6 2" opacity="0.8" />

        <text x="29" y="108" fill="#94a3b8" fontSize="9" fontWeight="700" textAnchor="middle" transform="rotate(-90 29 108)">
          DEFEND
        </text>
        <text x="371" y="108" fill="#94a3b8" fontSize="9" fontWeight="700" textAnchor="middle" transform="rotate(90 371 108)">
          ATTACK ENDZONE
        </text>

        {isHo && (
          <g>
            <ChalkX x={95} y={52} />
            <ChalkX x={90} y={105} />
            <ChalkX x={95} y={158} />
            <ChalkX x={195} y={34} />
            <ChalkX x={195} y={80} />
            <ChalkX x={195} y={130} />
            <ChalkX x={195} y={176} />
            <path d="M204 80 Q236 65 256 95" fill="none" stroke="#d47dc1" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
            <path d="M186 130 Q154 120 132 105" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
          </g>
        )}

        {isSide && (
          <g>
            <ChalkX x={240} y={150} />
            <ChalkX x={225} y={95} />
            <ChalkX x={275} y={32} />
            <ChalkX x={295} y={32} />
            <ChalkX x={315} y={32} />
            <ChalkX x={335} y={32} />
            <ChalkX x={352} y={32} />
            <path d="M275 42 Q310 105 358 138" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
          </g>
        )}

        {isSplit && (
          <g>
            <ChalkX x={95} y={90} />
            <ChalkX x={95} y={138} />
            <ChalkX x={195} y={32} />
            <ChalkX x={225} y={32} />
            <ChalkX x={255} y={32} />
            <ChalkX x={205} y={176} />
            <ChalkX x={238} y={176} />
            <path d="M195 42 Q215 98 175 112" fill="none" stroke="#d47dc1" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
            <path d="M238 166 Q275 130 315 142" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
          </g>
        )}

        {isCup && (
          <g>
            <ChalkX x={110} y={145} />
            <g stroke="#ee7280" strokeWidth="3.2" strokeLinecap="round">
              <line x1={134} y1={110} x2={140} y2={126} />
              <line x1={144} y1={136} x2={144} y2={154} />
              <line x1={140} y1={164} x2={134} y2={180} />
              <line x1={208} y1={43} x2={208} y2={61} />
              <line x1={208} y1={96} x2={208} y2={114} />
              <line x1={208} y1={149} x2={208} y2={167} />
              <line x1={295} y1={96} x2={295} y2={114} />
            </g>
          </g>
        )}

        {!isHo && !isSide && !isSplit && !isCup && (
          <g>
            <ChalkX x={95} y={105} />
            <ChalkX x={90} y={150} />
            <ChalkX x={170} y={105} />
            <ChalkX x={195} y={105} />
            <ChalkX x={220} y={105} />
            <ChalkX x={245} y={105} />
            <ChalkX x={270} y={105} />
            <path d="M170 96 Q185 52 140 62" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
            <path d="M270 96 Q305 60 330 72" fill="none" stroke="#d47dc1" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chalk-arrow)" />
          </g>
        )}
      </svg>
      <div className="px-3 py-1.5 bg-slate-950/90 border-t border-slate-800 text-slate-300 text-[11px] flex items-center justify-between gap-2">
        <span className="font-semibold text-white">{formation} Schematic</span>
        <span className="text-slate-400 truncate">Drop custom image in public/diagrams/</span>
      </div>
    </div>
  );
}
