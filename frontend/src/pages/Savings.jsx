import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { PiggyBank, TrendingDown, ArrowUpRight, Loader2, AlertCircle } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProducts, useSavingsReport } from '../hooks/useProducts';

export default function Savings() {

  useDocumentTitle("Savings")
  const { data, isPending, isError, error, refetch } = useSavingsReport();

  // Fetch up to 2 pages of products so all active products have their titles & prices
  const { data: page1 } = useProducts({ page: 1, limit: 50 });
  const { data: page2 } = useProducts({ page: 2, limit: 50 });

  if (isPending) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex items-center justify-center text-muted">
        <Loader2 className="w-6 h-6 animate-spin text-brand-700 mr-2" />
        <span>Calculating your total savings...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-md mx-auto my-16 bg-white border border-border rounded-2xl p-8 text-center shadow-sm">
        <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-ink mb-2">Could not load savings report</h2>
        <p className="text-xs text-muted mb-6">
          {error?.response?.data?.error || 'Please check your network connection or try again later.'}
        </p>
        <button
          onClick={() => refetch()}
          className="bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  // Combine products from pages into a lookup map
  const extractList = (res) =>
    res?.data || res?.products || (Array.isArray(res) ? res : []);
  const allProducts = [...extractList(page1), ...extractList(page2)];

  const productMap = {};
  allProducts.forEach((p) => {
    if (p?.id) productMap[p.id] = p;
  });

  // Extract raw array from savings-report response
  const rawItems =
    data?.products ||
    data?.items ||
    data?.breakdown ||
    data?.report ||
    data?.savings ||
    data?.perProduct ||
    data?.data ||
    (Array.isArray(data) ? data : null) ||
    Object.values(data || {}).find((val) => Array.isArray(val)) ||
    [];

  const groupedByProduct = {};

  rawItems.forEach((rawItem, idx) => {
    const item = rawItem?.product ? { ...rawItem.product, ...rawItem } : rawItem;
    const prodId = item.productId || item.id || `idx-${idx}`;
    const matchedProduct = productMap[prodId] || {};

    const title =
      item.title ||
      item.productTitle ||
      item.name ||
      matchedProduct.title ||
      null;

    const current = Number(
      item.currentPrice ??
      item.lastPrice ??
      item.priceAtAlert ??
      item.triggeredPrice ??
      item.newPrice ??
      item.priceAfter ??
      matchedProduct.lastPrice ??
      matchedProduct.currentPrice ??
      0
    );

    const target = Number(
      item.targetPrice ??
      matchedProduct.targetPrice ??
      0
    );

    const initial = Number(
      item.priceWhenTracked ??
      item.initialPrice ??
      item.highestPrice ??
      item.oldPrice ??
      item.priceBefore ??
      item.originalPrice ??
      matchedProduct.initialPrice ??
      matchedProduct.highestPrice ??
      current
    );

    // Check explicit saved fields first, then (initial - current), then (target - current)
    const explicitSaved =
      item.saved ??
      item.savings ??
      item.savedAmount ??
      item.amountSaved ??
      item.amount ??
      item.dropAmount ??
      item.priceDrop ??
      item.delta ??
      item.difference;

    let rowSaved = 0;
    if (explicitSaved !== undefined && explicitSaved !== null) {
      rowSaved = Math.max(0, Number(explicitSaved));
    } else if (initial > current && current > 0) {
      rowSaved = initial - current;
    } else if (target > current && current > 0) {
      rowSaved = target - current;
    }

    if (!groupedByProduct[prodId]) {
      groupedByProduct[prodId] = {
        id: prodId,
        title,
        initial: initial || current,
        current,
        target,
        saved: rowSaved,
      };
    } else {
      // If multiple ledger entries exist for the same product, sum the explicit savings or keep max
      if (explicitSaved !== undefined) {
        groupedByProduct[prodId].saved += rowSaved;
      } else {
        groupedByProduct[prodId].saved = Math.max(groupedByProduct[prodId].saved, rowSaved);
      }
    }
  });

  // Filter out deleted/orphaned ghost products that have no title and ₹0 price
  const normalizedItems = Object.values(groupedByProduct).filter(
    (item) => item.title && item.current > 0
  );

  const totalSaved = Number(
    data?.totalSaved ??
    data?.totalSavings ??
    data?.total ??
    normalizedItems.reduce((sum, item) => sum + item.saved, 0)
  );

  const chartData = normalizedItems
    .filter((d) => d.saved > 0)
    .map((d) => ({
      name: d.title.length > 16 ? d.title.slice(0, 16) + '...' : d.title,
      saved: d.saved,
    }));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-ink">Your Savings Report</h1>
        <p className="text-sm text-muted mt-1">
          Track how much money you&apos;ve saved since monitoring your products across stores
        </p>
      </div>

      {/* Hero Total Saved Card */}
      <div className="bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-sm mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <PiggyBank className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted block mb-1">
              Total Potential Savings
            </span>
            <span className="text-3xl sm:text-4xl font-extrabold text-emerald-600 block">
              ₹{totalSaved.toLocaleString('en-IN')}
            </span>
            <p className="text-xs text-muted mt-1">
              Across {normalizedItems.length} tracked {normalizedItems.length === 1 ? 'product' : 'products'}
              {typeof data?.totalDealsMatched === 'number'
                ? ` • ${data.totalDealsMatched} price drop ${data.totalDealsMatched === 1 ? 'alert' : 'alerts'} matched`
                : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Savings Bar Chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-border rounded-2xl p-6 shadow-sm mb-8">
          <h3 className="text-base font-bold text-ink mb-4">Savings by Product</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#9ca3af"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`}
                />
                <Tooltip
                  formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Saved']}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#e5e7eb',
                    fontSize: '12px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  }}
                />
                <Bar dataKey="saved" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Per-Product Breakdown Table */}
      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-base font-bold text-ink">Per-Product Breakdown</h3>
        </div>

        {normalizedItems.length === 0 ? (
          <div className="p-12 text-center text-muted text-sm">
            No savings data available yet. Keep tracking products as prices drop!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3.5 px-6">Product</th>
                  <th className="py-3.5 px-4">Initial / High</th>
                  <th className="py-3.5 px-4">Current Price</th>
                  <th className="py-3.5 px-4">Target Price</th>
                  <th className="py-3.5 px-6 text-right">Saved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {normalizedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-4 px-6 font-medium text-ink max-w-xs truncate">
                      <Link
                        to={`/products/${item.id}`}
                        className="hover:text-brand-700 inline-flex items-center gap-1 group"
                      >
                        <span className="truncate group-hover:underline">{item.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-muted" />
                      </Link>
                    </td>
                    <td className="py-4 px-4 text-muted">
                      ₹{item.initial.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-4 font-bold text-ink">
                      ₹{item.current.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-4 text-brand-700 font-medium">
                      {item.target ? `₹${Number(item.target).toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="py-4 px-6 text-right font-extrabold text-emerald-600">
                      {item.saved > 0 ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg text-xs border border-emerald-100">
                          <TrendingDown className="w-3.5 h-3.5" />
                          ₹{item.saved.toLocaleString('en-IN')}
                        </span>
                      ) : (
                        <span className="text-muted font-normal text-xs">₹0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}