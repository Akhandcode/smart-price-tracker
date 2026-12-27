import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { Loader2, TrendingDown, Info } from 'lucide-react';
import { getProductHistory } from '../api/product';

const RANGE_TABS = [
  { key: '7d', label: '7D', days: 7 },
  { key: '1w', label: '1W', days: 7 },
  { key: '1m', label: '1M', days: 30 },
  { key: '1y', label: '1Y', days: 365 },
];

export default function PriceChart({
  productId,
  targetPrice,
  insightPoints = null,
  insightLatestAnomaly = null,
  selectedAnomaly = null,
  onSelectAnomaly = () => {},
  onHistoryLoaded = () => {},
}) {
  const [range, setRange] = useState('1m');

  const { data, isPending, isError } = useQuery({
    queryKey: ['product-history', productId, range],
    queryFn: () => getProductHistory(productId, range),
  });

  const rawHistory = useMemo(() => {
    if (Array.isArray(insightPoints) && insightPoints.length > 0) {
      return insightPoints;
    }
    return data?.points || data?.history || [];
  }, [insightPoints, data]);

  const historyData = useMemo(() => {
    const activeTab = RANGE_TABS.find((t) => t.key === range) || RANGE_TABS[2];
    const cutoffMs = Date.now() - activeTab.days * 24 * 60 * 60 * 1000;

    return rawHistory.filter((pt) => {
      const rawDate = pt.scraped_at || pt.scrapedAt;
      if (!rawDate) return true;
      const ms = new Date(rawDate).getTime();
      return Number.isNaN(ms) ? true : ms >= cutoffMs;
    });
  }, [rawHistory, range]);

  useEffect(() => {
    if (Array.isArray(insightPoints) || data) {
      onHistoryLoaded(historyData, insightLatestAnomaly || data?.latestAnomaly || null);
    }
  }, [historyData, insightPoints, insightLatestAnomaly, data, onHistoryLoaded]);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  const validEntries = historyData
    .map((d) => ({
      price: Number(d.price),
      scrapedAt: d.scraped_at || d.scrapedAt,
    }))
    .filter((d) => !Number.isNaN(d.price));

  const prices = validEntries.map((d) => d.price);
  const lowestEntry = validEntries.reduce(
    (min, curr) => (!min || curr.price < min.price ? curr : min),
    null
  );
  const highestEntry = validEntries.reduce(
    (max, curr) => (!max || curr.price > max.price ? curr : max),
    null
  );
  const lowestPrice = lowestEntry?.price ?? 0;
  const highestPrice = highestEntry?.price ?? 0;
  const avgPrice =
    prices.length > 0
      ? Math.round(prices.reduce((acc, curr) => acc + curr, 0) / prices.length)
      : 0;
  const firstDateLabel = validEntries[0]?.scrapedAt
    ? formatDate(validEntries[0].scrapedAt)
    : 'Today';
  const hasPriceVariation = validEntries.length >= 2 && lowestPrice < highestPrice;

  const renderAnomalyDot = (props) => {
    const { cx, cy, payload } = props;
    if (cx == null || cy == null || !payload?.is_anomaly) return null;

    const pointTime = payload.scraped_at || payload.scrapedAt;
    const selectedTime = selectedAnomaly?.scraped_at || selectedAnomaly?.scrapedAt;
    const isSelected = Boolean(selectedTime && pointTime === selectedTime);

    return (
      <circle
        key={`anomaly-${pointTime}`}
        cx={cx}
        cy={cy}
        r={isSelected ? 7 : 5.5}
        fill="#d97706"
        stroke="#ffffff"
        strokeWidth={2}
        className="cursor-pointer"
        onClick={(e) => {
          e.stopPropagation();
          onSelectAnomaly(payload);
        }}
      />
    );
  };

  return (
    <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
      {/* Header & Range Selector Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-bold text-ink">Price History &amp; Analytics</h3>
          <p className="text-xs text-muted">
            Track trends, historical stats, and your target threshold
          </p>
        </div>

        <div className="inline-flex bg-gray-100 p-1 rounded-xl border border-border">
          {RANGE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRange(tab.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors uppercase ${
                range === tab.key
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stat Pills Row */}
      {prices.length > 0 && hasPriceVariation && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-gray-50 border border-border rounded-xl p-3 text-center">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-0.5">
              Lowest Observed
            </span>
            <span className="text-sm sm:text-base font-extrabold text-emerald-600 block">
              ₹{lowestPrice.toLocaleString('en-IN')}
            </span>
            {lowestEntry?.scrapedAt && (
              <span className="text-[11px] text-muted">
                on {formatDate(lowestEntry.scrapedAt)}
              </span>
            )}
          </div>

          <div className="bg-gray-50 border border-border rounded-xl p-3 text-center">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-0.5">
              Average
            </span>
            <span className="text-sm sm:text-base font-extrabold text-ink block">
              ₹{avgPrice.toLocaleString('en-IN')}
            </span>
            <span className="text-[11px] text-muted">{validEntries.length} checks</span>
          </div>

          <div className="bg-gray-50 border border-border rounded-xl p-3 text-center">
            <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-0.5">
              Highest Observed
            </span>
            <span className="text-sm sm:text-base font-extrabold text-red-600 block">
              ₹{highestPrice.toLocaleString('en-IN')}
            </span>
            {highestEntry?.scrapedAt && (
              <span className="text-[11px] text-muted">
                on {formatDate(highestEntry.scrapedAt)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Flat / Baseline History State */}
      {prices.length > 0 && !hasPriceVariation && (
        <div className="mb-6 space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Collecting baseline history:</strong> Only one price (₹
              {lowestPrice.toLocaleString('en-IN')}) has been observed since{' '}
              <strong>{firstDateLabel}</strong>. Historical Lowest and Highest range cannot be
              determined until the store price changes over upcoming checks.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-50 border border-border rounded-xl p-3 text-center">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-0.5">
                Tracking Since
              </span>
              <span className="text-sm sm:text-base font-extrabold text-ink">
                {firstDateLabel}
              </span>
            </div>
            <div className="bg-gray-50 border border-border rounded-xl p-3 text-center">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-0.5">
                Checks Recorded
              </span>
              <span className="text-sm sm:text-base font-extrabold text-ink">
                {validEntries.length}
              </span>
            </div>
            <div className="bg-gray-50 border border-border rounded-xl p-3 text-center">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider block mb-0.5">
                Baseline Price
              </span>
              <span className="text-sm sm:text-base font-extrabold text-brand-700">
                ₹{lowestPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Chart Container */}
      <div className="h-72 w-full">
        {isPending && !Array.isArray(insightPoints) ? (
          <div className="h-full flex items-center justify-center text-muted">
            <Loader2 className="w-5 h-5 animate-spin text-brand-700 mr-2" />
            <span>Loading history graph...</span>
          </div>
        ) : isError && !Array.isArray(insightPoints) ? (
          <div className="h-full flex flex-col items-center justify-center text-muted text-sm">
            <TrendingDown className="w-8 h-8 text-red-300 mb-2" />
            <span>Could not load price history for this product.</span>
          </div>
        ) : historyData.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted text-sm">
            <TrendingDown className="w-8 h-8 text-gray-300 mb-2" />
            <span>No price history recorded for this range yet.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={historyData}
              margin={{ top: 20, right: 10, left: -10, bottom: 0 }}
            >
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />

              <XAxis
                dataKey={(d) => d.scraped_at || d.scrapedAt}
                tickFormatter={formatDate}
                stroke="#9ca3af"
                fontSize={12}
                tickLine={false}
              />

              <YAxis
                stroke="#9ca3af"
                fontSize={12}
                tickLine={false}
                domain={['auto', 'auto']}
                tickFormatter={(val) => `₹${val}`}
              />

              <Tooltip
                formatter={(value, _name, item) => [
                  `₹${Number(value).toLocaleString('en-IN')}${
                    item?.payload?.is_anomaly ? ' (Anomaly)' : ''
                  }`,
                  'Price',
                ]}
                labelFormatter={(label) => new Date(label).toLocaleString('en-IN')}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e5e7eb',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                }}
              />

              {targetPrice && (
                <ReferenceLine
                  y={Number(targetPrice)}
                  stroke="#10b981"
                  strokeDasharray="4 4"
                  label={{
                    value: `Target: ₹${Number(targetPrice).toLocaleString('en-IN')}`,
                    fill: '#10b981',
                    fontSize: 11,
                    position: 'top',
                  }}
                />
              )}

              <Area
                type="monotone"
                dataKey="price"
                stroke="#4f46e5"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#priceGradient)"
                dot={renderAnomalyDot}
                activeDot={{ r: 5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}