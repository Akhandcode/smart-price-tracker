export default function BuyWaitGauge({ score = 50, label = 'HOLD' }) {
  const clampedScore = Math.max(0, Math.min(100, score));

  // Semi-circle arc math: Radius = 45, Arc length ≈ 141.37
  const radius = 45;
  const arcLength = Math.PI * radius;
  const strokeDashoffset = arcLength - (arcLength * clampedScore) / 100;

  const getBadgeStyle = (lbl) => {
    switch (lbl) {
      case 'STRONG_BUY':
        return 'bg-emerald-50 text-emerald-700 border-emerald-300';
      case 'BUY':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'WAIT':
      case 'HOLD':
      default:
        return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  const getStrokeColor = (lbl) => {
    switch (lbl) {
      case 'STRONG_BUY':
        return '#10b981'; // emerald-500
      case 'BUY':
        return '#22c55e'; // green-500
      case 'WAIT':
      case 'HOLD':
      default:
        return '#f59e0b'; // amber-500
    }
  };

  return (
    <div className="bg-white border border-border rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
      <h4 className="text-xs font-bold uppercase tracking-wider text-muted mb-4">
        Deal Recommendation Gauge
      </h4>

      {/* SVG Semi-Circle Gauge */}
      <div className="relative w-40 h-24 overflow-hidden flex items-end justify-center">
        <svg viewBox="0 0 120 70" className="w-full h-full overflow-visible">
          {/* Background Track Arc */}
          <path
            d="M 15 65 A 45 45 0 0 1 105 65"
            fill="none"
            stroke="#f3f4f6"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Foreground Colored Fill Arc */}
          <path
            d="M 15 65 A 45 45 0 0 1 105 65"
            fill="none"
            stroke={getStrokeColor(label)}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
          />
          {/* Score Text */}
          <text
            x="60"
            y="52"
            textAnchor="middle"
            className="text-2xl font-extrabold fill-ink"
            style={{ fontSize: '20px', fontWeight: 800 }}
          >
            {clampedScore}
          </text>
          <text
            x="60"
            y="66"
            textAnchor="middle"
            fill="#9ca3af"
            style={{ fontSize: '9px', fontWeight: 600, textTransform: 'uppercase' }}
          >
            Score / 100
          </text>
        </svg>
      </div>

      {/* Label Badge */}
      <span
        className={`mt-3 px-3 py-1 text-xs font-bold rounded-full border ${getBadgeStyle(
          label
        )}`}
      >
        {label.replace('_', ' ')}
      </span>
    </div>
  );
}