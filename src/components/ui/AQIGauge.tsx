import { getAQIInfo } from '../../utils/aqi';

interface AQIGaugeProps {
  aqi: number;
  size?: number;
}

export default function AQIGauge({ aqi, size = 180 }: AQIGaugeProps) {
  const info = getAQIInfo(aqi);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 20;
  const stroke = size / 10;
  const circumference = Math.PI * r; // half circle
  const pct = Math.min(aqi / 500, 1);
  const offset = circumference * (1 - pct);

  // Track arc path: from 180° to 0° (left to right, bottom half up)
  const startAngle = 180;
  const endAngle = 0;

  function polarToCartesian(angle: number) {
    const rad = (angle * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  const start = polarToCartesian(startAngle);
  const end = polarToCartesian(endAngle);

  // Needle angle: map 0-500 to 180-0 degrees
  const needleAngle = 180 - pct * 180;
  const needleLen = r - stroke;
  const needleX = cx + needleLen * Math.cos((needleAngle * Math.PI) / 180);
  const needleY = cy + needleLen * Math.sin((needleAngle * Math.PI) / 180);

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size / 2 + 30} viewBox={`0 0 ${size} ${size / 2 + 30}`}>
        {/* Background track */}
        <path
          d={`M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y}`}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={stroke}
          strokeLinecap="round"
        />

        {/* Gradient segments */}
        {[
          { pct: 0.1, color: '#22c55e' },
          { pct: 0.2, color: '#84cc16' },
          { pct: 0.3, color: '#eab308' },
          { pct: 0.4, color: '#f97316' },
          { pct: 0.6, color: '#ef4444' },
          { pct: 0.8, color: '#7c3aed' },
          { pct: 1.0, color: '#7f1d1d' },
        ].map((seg, i, arr) => {
          const prevPct = i === 0 ? 0 : arr[i - 1].pct;
          const segStart = polarToCartesian(180 - prevPct * 180);
          const segEnd = polarToCartesian(180 - seg.pct * 180);
          return (
            <path
              key={i}
              d={`M ${segStart.x} ${segStart.y} A ${r} ${r} 0 0 1 ${segEnd.x} ${segEnd.y}`}
              fill="none"
              stroke={seg.color}
              strokeWidth={stroke}
              strokeLinecap={i === arr.length - 1 ? 'round' : 'butt'}
              opacity={0.3}
            />
          );
        })}

        {/* Active arc */}
        <path
          d={`M ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y}`}
          fill="none"
          stroke={info.color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="aqi-gauge-arc"
          style={{ transition: 'stroke-dashoffset 1.5s ease-out' }}
        />

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleX}
          y2={needleY}
          stroke={info.color}
          strokeWidth={2.5}
          strokeLinecap="round"
          style={{ transition: 'x2 1.5s ease-out, y2 1.5s ease-out' }}
        />
        <circle cx={cx} cy={cy} r={6} fill={info.color} />
        <circle cx={cx} cy={cy} r={3} fill="white" />

        {/* AQI Value */}
        <text
          x={cx}
          y={cy + 20}
          textAnchor="middle"
          fontSize={size / 7}
          fontWeight="800"
          fill={info.color}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {Math.round(aqi)}
        </text>
        <text
          x={cx}
          y={cy + 32}
          textAnchor="middle"
          fontSize={size / 16}
          fill="#64748b"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          AQI
        </text>
      </svg>

      {/* Category Label */}
      <span
        className="text-sm font-semibold px-3 py-1 rounded-full mt-1"
        style={{ backgroundColor: `${info.color}18`, color: info.color }}
      >
        {info.category}
      </span>
    </div>
  );
}
