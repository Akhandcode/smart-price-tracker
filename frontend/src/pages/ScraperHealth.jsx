import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { getScraperHealth } from '../api/analytics';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const OUTCOME_STYLES = {
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CAPTCHA: 'bg-amber-50 text-amber-700 border-amber-200',
  E002: 'bg-orange-50 text-orange-700 border-orange-200',
  UNAVAILABLE: 'bg-gray-100 text-gray-700 border-gray-200',
  SELECTOR_ERROR: 'bg-red-50 text-red-700 border-red-200',
  TIMEOUT: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  OTHER: 'bg-gray-100 text-gray-700 border-gray-200',
};

export default function ScraperHealth() {
  useDocumentTitle('Scraper Health');
  const [days, setDays] = useState(7);

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['scraper-health', days],
    queryFn: () => getScraperHealth(days),
    retry: false,
  });

  const isForbidden = error?.response?.status === 403;
  const overall = data?.overall || { total: 0, success: 0, successRate: 0, outcomes: {} };
  const siteEntries = Object.entries(data?.bySite || {});

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-16 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-brand-50 text-brand-700 px-3 py-1 rounded-full text-xs font-semibold mb-2 border border-brand-100">
            <Activity className="w-3.5 h-3.5" />
            <span>Admin Observability</span>
          </div>
          <h1 className="text-2xl font-bold text-ink">Scraper Health Metrics</h1>
          <p className="text-sm text-muted mt-1">
            Persistent attempt outcomes, success rates, and average latency across stores.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="bg-white border border-border rounded-xl px-3.5 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-brand-700"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 bg-white border border-border hover:bg-gray-50 text-ink text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {isPending && (
        <div className="bg-white border border-border rounded-2xl p-12 text-center text-sm text-muted">
          Loading scraper health metrics...
        </div>
      )}

      {isError && (
        <div className="bg-white border border-border rounded-2xl p-10 text-center max-w-lg mx-auto">
          {isForbidden ? (
            <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto mb-3" />
          ) : (
            <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          )}
          <h2 className="text-lg font-bold text-ink mb-1">
            {isForbidden ? 'Admin Access Required' : 'Could Not Load Health Metrics'}
          </h2>
          <p className="text-xs text-muted">
            {isForbidden
              ? 'Your account email is not listed in ADMIN_EMAILS on the backend server.'
              : error?.response?.data?.error || 'Failed to fetch scraper health metrics.'}
          </p>
        </div>
      )}

      {!isPending && !isError && (
        <>
          {/* Overall Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-border rounded-2xl p-5 shadow-sm">
              <p className="text-xs font-medium text-muted">Overall Success Rate</p>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-3xl font-extrabold text-ink">
                  {overall.successRate}%
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs text-muted mt-1">
                {overall.success} of {overall.total} attempts succeeded
              </p>
            </div>

            <div className="bg-white border border-border rounded-2xl p-5 shadow-sm">
              <p className="text-xs font-medium text-muted">Total Scrape Attempts</p>
              <p className="text-3xl font-extrabold text-ink mt-1.5">{overall.total}</p>
              <p className="text-xs text-muted mt-1">Window: {data?.windowDays || days} days</p>
            </div>

            <div className="bg-white border border-border rounded-2xl p-5 shadow-sm">
              <p className="text-xs font-medium text-muted mb-2">Outcome Breakdown</p>
              {Object.keys(overall.outcomes || {}).length === 0 ? (
                <p className="text-xs text-muted">No scrape attempts recorded in this window.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(overall.outcomes).map(([outcome, count]) => (
                    <span
                      key={outcome}
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        OUTCOME_STYLES[outcome] || OUTCOME_STYLES.OTHER
                      }`}
                    >
                      {outcome}: {count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Per-Site Breakdown */}
          <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-ink mb-4">Performance by Store</h2>
            {siteEntries.length === 0 ? (
              <p className="text-sm text-muted">
                No site metrics yet. Run a product price check to start recording attempts.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {siteEntries.map(([site, info]) => (
                  <div
                    key={site}
                    className="border border-border rounded-xl p-5 bg-surface space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold uppercase tracking-wider text-ink">
                        {site}
                      </span>
                      <span className="text-xs font-semibold text-brand-700 bg-brand-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                        {info.successRate}% success
                      </span>
                    </div>

                    <div className="flex items-center gap-6 text-xs text-muted">
                      <span>
                        Attempts: <strong className="text-ink">{info.total}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Avg latency: <strong className="text-ink">{info.avgDurationMs} ms</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.entries(info.outcomes || {}).map(([outcome, count]) => (
                        <span
                          key={outcome}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                            OUTCOME_STYLES[outcome] || OUTCOME_STYLES.OTHER
                          }`}
                        >
                          {outcome}: {count}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
