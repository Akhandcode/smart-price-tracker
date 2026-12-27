import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import ProductInsights from '../components/ProductInsights';
import PriceChart from '../components/PriceChart';
import AnomalySummaryCard from '../components/AnomalySummaryCard';
import { ArrowLeft, PackageOpen, ExternalLink, AlertCircle, Loader2, Clock } from 'lucide-react';
import { useProduct } from '../hooks/useProducts';
import { timeAgo } from '../utils/timeAgo';
import { getProductInsight } from '../api/product';
import ProductActionPanel from '../components/ProductActionPanel';
import ProductAlternatives from '../components/ProductAlternatives';

const PENDING_POLL_INTERVAL_MS = 3000;
const PENDING_POLL_TIMEOUT_MS = 120000;

function formatProductStatus(product) {
  if (product?.active === false) return 'Paused';
  if (product?.status === 'pending') return 'Pending first check';
  if (product?.status === 'blocked') return 'Temporarily blocked';
  if (product?.status === 'failed') return 'Last check failed';
  return 'Active';
}

export default function ProductDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [pollingTimedOut, setPollingTimedOut] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState(null);
  const previousStatusRef = useRef(undefined);

  const { data: product, isPending, isError, error } = useProduct(id, {
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === 'pending' && !pollingTimedOut
        ? PENDING_POLL_INTERVAL_MS
        : false,
  });

  const { data: insightData } = useQuery({
    queryKey: ['product-insight', id],
    queryFn: () => getProductInsight(id),
    enabled: Boolean(id),
  });

  const isPendingScrape = product?.status === 'pending';

  useEffect(() => {
    if (!isPendingScrape) {
      const resetId = setTimeout(() => setPollingTimedOut(false), 0);
      return () => clearTimeout(resetId);
    }

    const timeoutId = setTimeout(() => {
      setPollingTimedOut(true);
    }, PENDING_POLL_TIMEOUT_MS);

    return () => clearTimeout(timeoutId);
  }, [isPendingScrape, id]);

  useEffect(() => {
    const currentStatus = product?.status;
    if (previousStatusRef.current === 'pending' && currentStatus && currentStatus !== 'pending') {
      queryClient.invalidateQueries({ queryKey: ['product-history', id] });
      queryClient.invalidateQueries({ queryKey: ['product-insight', id] });
      queryClient.invalidateQueries({ queryKey: ['product-alternatives', id] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
    previousStatusRef.current = currentStatus;
  }, [product?.status, id, queryClient]);

  const handleHistoryLoaded = useCallback((pts, latest) => {
    const list = Array.isArray(pts) ? pts : [];
    const fallbackLatest = [...list].reverse().find((pt) => pt.is_anomaly) || null;
    setSelectedAnomaly(latest || fallbackLatest);
  }, []);

  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center gap-2 text-muted">
          <Loader2 className="w-6 h-6 animate-spin text-brand-700" />
          <span>Loading product details...</span>
        </div>
      </div>
    );
  }

  if (isError) {
    const status = error?.response?.status;
    const isNotFound = status === 404 || error?.message?.includes('404');

    return (
      <div className="min-h-screen bg-gray-50 p-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-border rounded-xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-ink mb-2">
            {isNotFound ? 'Product Not Found' : 'Failed to Load Product'}
          </h2>
          <p className="text-muted text-sm mb-6">
            {isNotFound
              ? "The product you're looking for doesn't exist or may have been deleted."
              : 'An error occurred while fetching product details. Please try again later.'}
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 bg-brand-700 text-white font-medium px-5 py-2.5 rounded-lg hover:bg-brand-800 transition-colors w-full"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <div className="bg-white border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to dashboard</span>
          </Link>

          {product?.url && (
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800 bg-brand-50 px-3 py-1.5 rounded-lg border border-brand-100 transition-colors"
            >
              <span>View on Store</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pt-8">
        {isPendingScrape && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 flex items-center gap-3 text-sm ${
              pollingTimedOut
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-brand-50 border-brand-200 text-brand-800'
            }`}
          >
            {pollingTimedOut ? (
              <Clock className="w-4 h-4 shrink-0" />
            ) : (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            )}
            <span>
              {pollingTimedOut
                ? 'This is taking longer than usual. The scraper is still running in the background—you can check back shortly or click Check Price Now.'
                : 'Fetching initial price and product details... This page will update automatically.'}
            </span>
          </div>
        )}

        <div className="bg-white border border-border rounded-2xl p-6 md:p-8 shadow-sm mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
            <div className="h-64 md:h-80 bg-gray-50 rounded-xl border border-border flex items-center justify-center p-4">
              {product?.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="h-full object-contain"
                />
              ) : (
                <PackageOpen className="w-16 h-16 text-gray-300" />
              )}
            </div>

            <div className="md:col-span-2 flex flex-col h-full justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold text-muted bg-gray-100 px-2.5 py-1 rounded-md">
                  {product?.site || 'STORE'}
                </span>
                <h1 className="text-2xl font-bold text-ink mt-3 mb-4">
                  {product?.title || 'Product Details'}
                </h1>

                <div className="flex items-baseline gap-4 mb-6">
                  <div>
                    <span className="text-xs text-muted block mb-1">Current Price</span>
                    <span className="text-3xl font-extrabold text-ink">
                      {product?.lastPrice !== null && product?.lastPrice !== undefined
                        ? `₹${Number(product.lastPrice).toLocaleString('en-IN')}`
                        : 'Checking...'}
                    </span>
                  </div>

                  <div className="border-l border-border pl-4">
                    <span className="text-xs text-muted block mb-1">Target Price</span>
                    <span className="text-xl font-bold text-brand-700">
                      {product?.targetPrice
                        ? `₹${Number(product.targetPrice).toLocaleString('en-IN')}`
                        : 'Not set'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-muted pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Last checked: {timeAgo(product?.lastCheckedAt)}</span>
                  {product?.active !== false && product?.nextCheckAt && (
                    <span>
                      Next check:{' '}
                      {new Date(product.nextCheckAt).toLocaleString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
                <span className="font-medium text-ink">
                  Status: {formatProductStatus(product)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <ProductActionPanel product={product} />

        <div className="mb-8">
          <PriceChart
            productId={id}
            targetPrice={product?.targetPrice}
            insightPoints={insightData?.points}
            insightLatestAnomaly={insightData?.latestAnomaly}
            selectedAnomaly={selectedAnomaly}
            onSelectAnomaly={setSelectedAnomaly}
            onHistoryLoaded={handleHistoryLoaded}
          />
          <AnomalySummaryCard point={selectedAnomaly} />
        </div>

        <div className="mb-8">
          <ProductInsights productId={id} />
        </div>

        <div className="mb-8">
          <ProductAlternatives productId={id} />
        </div>
      </div>
    </div>
  );
}