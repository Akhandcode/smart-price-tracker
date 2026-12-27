function formatInr(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return null;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

function formatReadableDate(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function AnomalySummaryCard({ point }) {
  if (!point?.is_anomaly) return null;

  const price = Number(point.price);
  const baseline = Number(point.rolling_median);
  const hasBaseline = Number.isFinite(baseline) && baseline > 0 && Number.isFinite(price);

  const diff = hasBaseline ? price - baseline : 0;
  const pctChange = hasBaseline ? Math.round((Math.abs(diff) / baseline) * 100) : 0;
  const isDrop = diff < 0;

  const formattedPrice = formatInr(price);
  const formattedBaseline = formatInr(baseline);
  const formattedDiff = formatInr(Math.abs(diff));
  const formattedDate = formatReadableDate(point.scraped_at || point.scrapedAt);

  return (
    <div className="mt-4 rounded-xl border border-border bg-white p-4 text-sm text-zinc-800 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 mb-1.5">
        <span className="font-medium text-zinc-700">
          {isDrop ? 'Price drop notice' : 'Price spike notice'}
          {pctChange > 0 ? ` · ${pctChange}% ${isDrop ? 'below' : 'above'} usual` : ''}
        </span>
        {formattedDate && <span>{formattedDate}</span>}
      </div>

      {hasBaseline ? (
        <p className="text-sm font-medium text-zinc-900">
          {isDrop
            ? `Price was ${formattedPrice} instead of the usual ${formattedBaseline} (${formattedDiff} less).`
            : `Price was ${formattedPrice} instead of the usual ${formattedBaseline} (${formattedDiff} more).`}
        </p>
      ) : (
        <p className="text-sm font-medium text-zinc-900">
          Unusual price of {formattedPrice} recorded.
        </p>
      )}

      <p className="text-xs text-zinc-500 mt-1">
        {isDrop
          ? 'Lower than recent prices—check the store listing to see if it is still available.'
          : 'Higher than recent prices—you may want to wait for it to come back down.'}
      </p>
    </div>
  );
}