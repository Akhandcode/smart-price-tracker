import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePublicProduct } from '../hooks/useProducts';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ExternalLink, PackageOpen, Loader2, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export default function PublicProduct() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const { data, isPending, isError } = usePublicProduct(slug);

  const product = data?.product || data?.item || data;
  const title = product?.title || product?.name || 'Public Product';
  useDocumentTitle(title);

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-muted">
        <Loader2 className="w-6 h-6 animate-spin text-brand-700 mr-2" />
        <span>Loading shared deal...</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white border border-border rounded-2xl p-8 max-w-md w-full text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-ink mb-1">Deal Not Found</h1>
          <p className="text-xs text-muted mb-6">
            This shared deal link may have expired or the product is no longer public.
          </p>
          <Link
            to="/login"
            className="inline-block bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            Go to PriceTracker
          </Link>
        </div>
      </div>
    );
  }

  // Normalize product data from backend response
  const imageUrl = product.imageUrl || product.image || product.thumbnail;
  const site = product.site || product.store || 'Store';
  const url = product.url || product.productUrl;
  const currentPrice = Number(product.lastPrice ?? product.currentPrice ?? product.price ?? 0);
  const originalPrice = Number(product.originalPrice ?? product.highestPrice ?? product.mrp ?? 0);

  // Normalize price history chart data
  const rawHistory = product.history || product.priceHistory || product.prices || [];
  const chartData = rawHistory.map((h) => ({
    date: new Date(h.date || h.timestamp || h.createdAt).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
    }),
    price: Number(h.price || h.amount || 0),
  }));

  // Fallback chart point if history is empty
  if (chartData.length === 0 && currentPrice > 0) {
    chartData.push({ date: 'Today', price: currentPrice });
  }

  const handleTrackYourself = () => {
    if (url) {
      navigate('/products/new', { state: { prefilledUrl: url } });
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-between">
      {/* Minimal Public Header (No Navigation Actions per Roadmap) */}
      <header className="bg-white border-b border-border py-4 px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span className="font-extrabold text-lg text-ink tracking-tight flex items-center gap-2">
            <span className="bg-brand-700 text-white text-xs px-2 py-1 rounded-lg">PT</span>
            PriceTracker
          </span>
          <Link
            to="/login"
            className="text-xs font-semibold text-brand-700 hover:underline"
          >
            Sign In / Register
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 w-full flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Product Image & Store Details */}
          <div className="bg-white border border-border rounded-2xl p-6 shadow-sm flex flex-col items-center text-center h-fit">
            <div className="w-full h-64 bg-gray-50 rounded-xl p-4 border border-border flex items-center justify-center relative mb-6">
              <span className="absolute top-3 right-3 bg-gray-100 text-muted uppercase text-[10px] font-bold px-2 py-0.5 rounded">
                {site}
              </span>
              {imageUrl ? (
                <img src={imageUrl} alt={title} className="h-full object-contain" />
              ) : (
                <PackageOpen className="w-16 h-16 text-gray-300" />
              )}
            </div>

            <h1 className="text-base font-bold text-ink line-clamp-3 mb-4">{title}</h1>

            <div className="flex items-baseline justify-center gap-3 mb-6 w-full">
              <span className="text-2xl font-extrabold text-ink">
                {currentPrice ? `₹${currentPrice.toLocaleString('en-IN')}` : 'Check price'}
              </span>
              {originalPrice > currentPrice && (
                <span className="text-sm text-muted line-through">
                  ₹{originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </div>

            <div className="w-full space-y-3">
              <button
                type="button"
                onClick={handleTrackYourself}
                className="w-full bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>Track this yourself</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full border border-border hover:bg-gray-50 text-ink text-xs font-semibold py-3 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <span>View Original Store Listing</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Right Column: Read-Only Price History Chart */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-ink">Price History Trend</h3>
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Deal</span>
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="publicPriceGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val}`}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip
                      formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Price']}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        borderColor: '#e5e7eb',
                        fontSize: '12px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#publicPriceGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Call to Action Banner */}
            <div className="bg-brand-50 border border-brand-100 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-brand-900">Never miss a price drop again</h4>
                <p className="text-xs text-brand-700 mt-0.5">
                  Set custom target prices, receive instant Discord/Telegram alerts, and monitor all your favorite stores in one place.
                </p>
              </div>
              <Link
                to="/login"
                className="shrink-0 bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-sm"
              >
                Get Started Free
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-border py-6 text-center text-xs text-muted">
        Powered by PriceTracker • Public Deal Sharing
      </footer>
    </div>
  );
}