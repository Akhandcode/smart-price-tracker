import { useQuery } from '@tanstack/react-query';
import { Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { getProductInsight } from '../api/product';
import BuyWaitGauge from './buyWaitGauge';

const CONFIDENCE_LABELS = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
};

export default function ProductInsights({ productId }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ['product-insight', productId],
    queryFn: () => getProductInsight(productId),
  });

  if (isPending) {
    return (
      <div className="bg-white border border-border rounded-2xl p-6 flex items-center justify-center h-48 shadow-sm">
        <Loader2 className="w-5 h-5 animate-spin text-brand-700 mr-2" />
        <span className="text-sm text-muted">Loading price intelligence...</span>
      </div>
    );
  }

  if (isError || !data) {
    return null;
  }

  const insights = data.insights || {};

  if (data.status === 'INSUFFICIENT_DATA' || insights.insufficientData) {
    const firstDate = insights.firstTrackedAt
      ? new Date(insights.firstTrackedAt).toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
        })
      : null;

    return (
      <div className="bg-white border border-border rounded-2xl p-6 flex items-center gap-4 shadow-sm">
        <div className="p-3 bg-amber-50 text-amber-600 rounded-xl shrink-0">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-ink">Gathering Price History</h4>
          <p className="text-xs text-muted mt-0.5">
            {firstDate
              ? `Tracking began on ${firstDate} (${insights.snapshotCount || 1} check recorded at a single price). We need observed price changes over time before judging whether the current price is a historical high or low.`
              : 'This product is new. We need a few more scheduled price checks with price movement before generating deal recommendations.'}
          </p>
        </div>
      </div>
    );
  }

  const label = insights.label || 'HOLD';
  const scoreMap = { STRONG_BUY: 90, BUY: 75, HOLD: 50, WAIT: 25 };
  const score = insights.score || scoreMap[label] || 50;

  const formatShortDate = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const explanation = data.explanation;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Left Column: Custom SVG Gauge */}
      <BuyWaitGauge score={score} label={label} />

      {/* Right Column: Key Intelligence Metrics */}
      <div className="md:col-span-2 bg-white border border-border rounded-2xl p-6 flex flex-col justify-between shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-4 h-4 text-brand-700" />
            <h3 className="text-base font-bold text-ink">Price Intelligence</h3>
          </div>
          <p className="text-xs text-muted mb-6">
            Based on {insights.snapshotCount || 'recorded'} valid price checks
            {insights.suspectReadingsCount > 0
              ? ` (${insights.suspectReadingsCount} suspect ${
                  insights.suspectReadingsCount === 1 ? 'reading' : 'readings'
                } filtered out)`
              : ''}
            .
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-gray-50 border border-border rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
              All-Time Low
            </span>
            <span className="text-sm sm:text-base font-extrabold text-emerald-600 block">
              {insights.lowestEver != null
                ? `₹${Number(insights.lowestEver).toLocaleString('en-IN')}`
                : 'N/A'}
            </span>
            {formatShortDate(insights.lowestAt) && (
              <span className="text-[11px] text-muted">{formatShortDate(insights.lowestAt)}</span>
            )}
          </div>

          <div className="bg-gray-50 border border-border rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
              All-Time High
            </span>
            <span className="text-sm sm:text-base font-extrabold text-red-600 block">
              {insights.highestEver != null
                ? `₹${Number(insights.highestEver).toLocaleString('en-IN')}`
                : 'N/A'}
            </span>
            {formatShortDate(insights.highestAt) && (
              <span className="text-[11px] text-muted">{formatShortDate(insights.highestAt)}</span>
            )}
          </div>

          <div className="bg-gray-50 border border-border rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
              30D Average
            </span>
            <span className="text-sm sm:text-base font-extrabold text-ink block">
              {insights.avg30d ? `₹${Number(insights.avg30d).toLocaleString('en-IN')}` : 'N/A'}
            </span>
          </div>

          <div className="bg-gray-50 border border-border rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1">
              Volatility
            </span>
            <span className="text-sm sm:text-base font-extrabold text-ink block">
              {insights.volatility ||
                (insights.volatilityScore != null ? `${insights.volatilityScore}%` : 'Low')}
            </span>
            <span className="text-[11px] text-brand-700 font-semibold">
              {insights.dealRating || label.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Pre-computed Grounded Explanation */}
        {explanation && (
          <div className="mt-4 rounded-xl border border-border bg-gray-50/70 p-4 text-xs text-ink">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="font-bold uppercase tracking-wider text-brand-700">
                {label.replace('_', ' ')}
              </span>
              <span className="text-[11px] text-muted">
                {CONFIDENCE_LABELS[explanation.confidence] || 'Grounded in tracked history'}
              </span>
            </div>
            <p className="text-sm font-semibold text-ink mb-1">{explanation.headline}</p>
            <p className="text-muted leading-relaxed">{explanation.reason}</p>
          </div>
        )}
      </div>
    </div>
  );
}