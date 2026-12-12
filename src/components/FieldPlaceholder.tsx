import { useId } from 'react';

interface FieldPlaceholderProps {
  formation: string;
  situation: string;
}

function ChalkO({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9.5} fill="#10192a" stroke="#2aedc1" strokeWidth="2.2" />
      <text
        x={x}
        y={y}
        fill="#f4f7fa"
        fontSize="10"
        fontWeight="700"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {label}
      </text>
    </g>
  );
}

export function FieldPlaceholder({ formation, situation }: FieldPlaceholderProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `chalk-bg-${uid}`;
  const goldArrowId = `chalk-arrow-gold-${uid}`;
  const magentaArrowId = `chalk-arrow-magenta-${uid}`;

  const f = formation.toLowerCase();
  const isCup = f.includes('cup') || situation === 'Defense';
  const isHo = !isCup && f.includes('ho');
  const isSide = !isCup && !isHo && f.includes('side');
  const isSplit = !isCup && !isHo && !isSide && f.includes('split');

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-sm">
      <svg
        viewBox="0 0 400 210"
        className="w-full h-auto block"
        role="img"
        aria-label={`${formation} chalkboard formation diagram placeholder`}
      >
        <defs>
          <radialGradient id={bgId} cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0c1322" />
          </radialGradient>
          <marker id={goldArrowId} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ccba1c" />
          </marker>
          <marker id={magentaArrowId} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#d47dc1" />
          </marker>
        </defs>

        {/* Matte Chalkboard */}
        <rect width="400" height="210" fill={`url(#${bgId})`} />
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
            <ChalkO x={95} y={52} label="1" />
            <ChalkO x={90} y={105} label="2" />
            <ChalkO x={95} y={158} label="3" />
            <ChalkO x={195} y={34} label="a" />
            <ChalkO x={195} y={80} label="b" />
            <ChalkO x={195} y={130} label="c" />
            <ChalkO x={195} y={176} label="d" />
            <path d="M206 80 Q238 65 258 95" fill="none" stroke="#d47dc1" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${magentaArrowId})`} />
            <path d="M183 130 Q152 120 132 105" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${goldArrowId})`} />
          </g>
        )}

        {isSide && (
          <g>
            <ChalkO x={240} y={150} label="6" />
            <ChalkO x={225} y={95} label="7" />
            <ChalkO x={272} y={30} label="1" />
            <ChalkO x={294} y={30} label="2" />
            <ChalkO x={316} y={30} label="3" />
            <ChalkO x={338} y={30} label="4" />
            <ChalkO x={360} y={30} label="5" />
            <path d="M272 42 Q310 105 358 138" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${goldArrowId})`} />
          </g>
        )}

        {isSplit && (
          <g>
            <ChalkO x={95} y={90} label="6" />
            <ChalkO x={95} y={138} label="7" />
            <ChalkO x={195} y={32} label="1" />
            <ChalkO x={225} y={32} label="2" />
            <ChalkO x={255} y={32} label="3" />
            <ChalkO x={205} y={176} label="4" />
            <ChalkO x={238} y={176} label="5" />
            <path d="M195 44 Q215 98 175 112" fill="none" stroke="#d47dc1" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${magentaArrowId})`} />
            <path d="M238 164 Q275 130 315 142" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${goldArrowId})`} />
          </g>
        )}

        {isCup && (
          <g>
            <ChalkO x={102} y={76} label="7" />
            <ChalkO x={108} y={145} label="6" />
            <ChalkO x={100} y={182} label="5" />
            <ChalkO x={182} y={42} label="1" />
            <ChalkO x={182} y={105} label="2" />
            <ChalkO x={182} y={168} label="3" />
            <ChalkO x={272} y={105} label="4" />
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
            <ChalkO x={95} y={105} label="6" />
            <ChalkO x={90} y={150} label="7" />
            <ChalkO x={170} y={105} label="1" />
            <ChalkO x={195} y={105} label="2" />
            <ChalkO x={220} y={105} label="3" />
            <ChalkO x={245} y={105} label="4" />
            <ChalkO x={270} y={105} label="5" />
            <path d="M170 93 Q185 50 140 60" fill="none" stroke="#ccba1c" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${goldArrowId})`} />
            <path d="M270 93 Q305 58 330 70" fill="none" stroke="#d47dc1" strokeWidth="2.4" strokeLinecap="round" markerEnd={`url(#${magentaArrowId})`} />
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
