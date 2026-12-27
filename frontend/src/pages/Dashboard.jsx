import { useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useProducts } from "../hooks/useProducts";
import {
  PackageOpen,
  AlertCircle,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import ProductCard from "../components/ProductCard";

export default function Dashboard() {
  useDocumentTitle("Dashboard");

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const limit = 9;

  // Pass page, limit, and search parameters into queryKey and queryFn
  const { data, isPending, isError, error, refetch } = useProducts(
    { page, limit, search: searchQuery },
    { placeholderData: keepPreviousData },
  );

  const products =
    data?.data || (Array.isArray(data) ? data : data?.products) || [];
  const totalPages =
    data?.totalPages || Math.ceil((data?.total || 0) / limit) || 1;

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setPage(1); // Reset back to page 1 on search input change
  };

  
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Page Header & Search Bar Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-ink">Your products</h1>
          <p className="text-sm text-muted mt-1">
            Monitor price drops and target alerts across your tracked items
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search Bar Input */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="text"
              placeholder="Search by title or store..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full bg-white border border-border rounded-lg pl-10 pr-4 py-2 text-xs font-medium text-ink focus:outline-none focus:border-brand-700 shadow-sm transition-colors"
            />
          </div>

          <Link
            to="/products/new"
            className="bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add product
          </Link>
        </div>
      </div>

      {/* STATE 1: Loading (6 Skeleton Cards) */}
      {isPending && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-white border border-border rounded-xl overflow-hidden animate-pulse"
            >
              <div className="h-48 bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="flex justify-between">
                  <div className="h-3 w-16 bg-gray-200 rounded" />
                  <div className="h-5 w-14 bg-gray-200 rounded-full" />
                </div>
                <div className="h-4 w-full bg-gray-200 rounded" />
                <div className="h-4 w-2/3 bg-gray-200 rounded" />
                <div className="pt-2">
                  <div className="h-7 w-28 bg-gray-200 rounded mb-1" />
                  <div className="h-3 w-20 bg-gray-200 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STATE 2: Error State with Retry Button */}
      {!isPending && isError && (
        <div className="bg-white border border-border rounded-xl p-12 text-center max-w-md mx-auto my-8">
          <div className="w-12 h-12 rounded-full bg-caution-50 text-caution-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-ink mb-2">
            Something went wrong
          </h2>
          <p className="text-sm text-muted mb-6">
            {error?.response?.data?.error ||
              "Could not load your products. Please try again."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* STATE 3: Empty State */}
      {!isPending && !isError && products.length === 0 && (
        <div className="bg-white border border-border rounded-xl p-12 text-center max-w-md mx-auto my-8">
          <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-4">
            <PackageOpen className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-ink mb-2">
            {searchQuery
              ? "No matching products found"
              : "You're not tracking anything yet"}
          </h2>
          <p className="text-sm text-muted mb-6">
            {searchQuery
              ? "Try checking your search terms or clearing the filter."
              : "Paste an Amazon or Flipkart product link to start monitoring price drops automatically."}
          </p>
          {!searchQuery && (
            <Link
              to="/products/new"
              className="inline-flex items-center gap-2 bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add your first product
            </Link>
          )}
        </div>
      )}

      {/* STATE 4: Success State (Product Grid + Pagination Controls) */}
      {!isPending && !isError && products.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                title={product.title || "Fetching product details..."}
                id={product.id}
                site={product.site || product.store || "Store"}
                lastPrice={product.lastPrice ?? product.currentPrice}
                targetPrice={product.targetPrice}
                label={product.label || product.signal || "HOLD"}
                imageUrl={product.imageUrl || product.image}
              />
            ))}
          </div>

          {/* Pagination Controls Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white border border-border rounded-xl px-6 py-4 shadow-sm">
              <span className="text-xs text-muted font-medium">
                Page <span className="font-bold text-ink">{page}</span> of{" "}
                <span className="font-bold text-ink">{totalPages}</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted hover:text-ink hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted hover:text-ink hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
