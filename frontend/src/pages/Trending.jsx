import { useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Plus,
  ExternalLink,
  Loader2,
  PackageOpen,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useTrendingProducts } from "../hooks/useProducts";
import { timeAgo } from "../utils/timeAgo";

export default function Trending() {
  const navigate = useNavigate();
  useDocumentTitle("Trending")

  const { data, isPending, isError } = useTrendingProducts();

  // Backend returns `res.status(200).json(results)` which is an array
  const trendingList = Array.isArray(data) ? data : data?.data || [];

  const handleTrackThis = (productUrl) => {
    navigate("/products/new", { state: { prefilledUrl: productUrl } });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-brand-50 text-brand-700 px-3 py-1 rounded-full text-xs font-semibold mb-2 border border-brand-100">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Community Discovery</span>
          </div>
          <h1 className="text-2xl font-bold text-ink">
            Trending Deals & Price Drops
          </h1>
          <p className="text-sm text-muted mt-1">
            Biggest 7-day price drops across tracked products.
          </p>
        </div>
      </div>

      {/* 1. Loading State */}
      {isPending && (
        <div className="flex items-center justify-center py-24 text-muted">
          <Loader2 className="w-6 h-6 animate-spin text-brand-700 mr-2" />
          <span>Loading trending deals...</span>
        </div>
      )}

      {/* 2. Error State */}
      {isError && (
        <div className="bg-white border border-border rounded-2xl p-12 text-center text-muted">
          <p className="text-sm font-medium">
            Failed to load trending items. Please try again later.
          </p>
        </div>
      )}

      {/* 3. Empty State */}
      {!isPending && !isError && trendingList.length === 0 && (
        <div className="bg-white border border-border rounded-2xl p-12 text-center text-muted">
          <PackageOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-medium">
            No trending deals cached yet. Check back soon!
          </p>
        </div>
      )}

      {/* 4. Trending Grid */}
      {!isPending && !isError && trendingList.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trendingList.map((item) => {
            // Extract nested `product` from your backend response
            const product = item.product || {};
            const dropPercent = Math.round(Number(item.dropPercent7d || 0));
            const currentPrice =
              product.lastPrice ?? product.currentPrice ?? product.price;

            return (
              <div
                key={item.productId || item.id}
                className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between hover:border-brand-700 transition-colors"
              >
                <div>
                  {/* Image & Badges */}
                  <div className="h-48 bg-gray-50 p-4 border-b border-border flex items-center justify-center relative">
                    {dropPercent > 0 && (
                      <span className="absolute top-3 left-3 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-1 rounded-lg">
                        -{dropPercent}% (7d)
                      </span>
                    )}
                    <span className="absolute top-3 right-3 bg-gray-100 text-muted uppercase text-[10px] font-bold px-2 py-0.5 rounded">
                      {product.site || product.store || "Store"}
                    </span>

                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.title || "Product"}
                        className="h-full object-contain"
                      />
                    ) : (
                      <PackageOpen className="w-12 h-12 text-gray-300" />
                    )}
                  </div>

                  {/* Product Title & Price */}
                  <div className="p-5">
                    <Link to={`/products/${item.productId}`}>
                      <h3 className="text-sm font-bold text-ink hover:underline">
                        {product.title}
                      </h3>
                    </Link>

                    <div className="flex items-baseline justify-between gap-3 mb-4 mt-2">
                      <span className="text-xl font-extrabold text-ink">
                        {currentPrice !== null && currentPrice !== undefined
                          ? `₹${Number(currentPrice).toLocaleString("en-IN")}`
                          : "Check price"}
                      </span>
                      {item.computedAt && (
                        <span className="text-[11px] text-muted">
                          Updated {timeAgo(item.computedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-5 pt-0 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTrackThis(product.url)}
                    className="flex-1 bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold py-2.5 px-3 rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Track this</span>
                  </button>

                  {product.url && (
                    <a
                      href={product.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 border border-border hover:bg-gray-50 text-muted hover:text-ink rounded-xl transition-colors"
                      title="View Original Store Listing"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
