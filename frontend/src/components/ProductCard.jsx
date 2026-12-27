import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  PackageOpen,
  Pause,
  Play,
  Trash2,
  Loader2,
  Check,
  X,
} from 'lucide-react';
import { deleteProduct, updateProductSchedule } from '../api/product';
import timeAgo from '../utils/timeAgo';

export default function ProductCard(props) {
  // Works whether you pass <ProductCard product={product} /> or individual props
  const product = props.product || props;

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const queryClient = useQueryClient();

  // Your backend uses `active: true | false`
  const isPaused =
    product.active === false ||
    Boolean(product.isPaused) ||
    product.status === 'PAUSED';

  const hasPrice = product.lastPrice !== null && product.lastPrice !== undefined;

  // 1. DELETE Mutation -> calls deleteProduct(id)
  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(product.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // 2. PAUSE / RESUME Mutation -> calls updateProductSchedule(id, { active, checkInterval })
  const toggleScheduleMutation = useMutation({
    mutationFn: (nextPausedState) =>
      updateProductSchedule(product.id, {
        active: !nextPausedState,
        checkInterval: product.checkInterval,
      }),
    onMutate: async (nextPausedState) => {
      await queryClient.cancelQueries({ queryKey: ['products'] });

      const previousQueries = queryClient.getQueriesData({ queryKey: ['products'] });

      queryClient.setQueriesData({ queryKey: ['products'] }, (oldData) => {
        if (!oldData) return oldData;

        const updateItem = (item) =>
          item.id === product.id
            ? {
                ...item,
                active: !nextPausedState,
                isPaused: nextPausedState,
              }
            : item;

        if (Array.isArray(oldData.data)) {
          return { ...oldData, data: oldData.data.map(updateItem) };
        }
        if (Array.isArray(oldData)) {
          return oldData.map(updateItem);
        }
        return oldData;
      });

      return { previousQueries };
    },
    onError: (_err, _nextPausedState, context) => {
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, oldData]) => {
          queryClient.setQueryData(queryKey, oldData);
        });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const getBadgeStyle = (label) => {
    switch (label) {
      case 'STRONG_BUY':
        return 'bg-emerald-50 text-emerald-700 border-emerald-300';
      case 'BUY':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'WAIT':
      case 'HOLD':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div
      className={`bg-white border border-border rounded-xl overflow-hidden hover:border-brand-700 transition-all flex flex-col group relative ${
        isPaused ? 'opacity-75' : ''
      }`}
    >
      {/* Clickable Card Area (navigates to Product Detail) */}
      <Link to={`/products/${product.id}`} className="flex flex-col flex-grow">
        <div className="h-48 bg-gray-50 flex items-center justify-center p-4 border-b border-border overflow-hidden relative">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.title || 'Product'}
              className={`h-full object-contain transition-transform ${
                isPaused ? 'grayscale-[40%]' : 'group-hover:scale-105'
              }`}
            />
          ) : (
            <PackageOpen className="w-12 h-12 text-gray-300" />
          )}

          {isPaused ? (
            <span className="absolute top-3 left-3 bg-gray-900/80 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Paused
            </span>
          ) : product.status === 'pending' ? (
            <span className="absolute top-3 left-3 bg-brand-700/90 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Pending
            </span>
          ) : product.status === 'blocked' ? (
            <span className="absolute top-3 left-3 bg-amber-600/90 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Blocked
            </span>
          ) : product.status === 'failed' ? (
            <span className="absolute top-3 left-3 bg-red-600/90 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
              Check Failed
            </span>
          ) : null}
        </div>

        <div className="p-4 pb-0 flex flex-col flex-grow">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase tracking-wider font-semibold text-muted">
              {product.site || 'AMAZON'}
            </span>
            {product.label && (
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold ${getBadgeStyle(
                  product.label
                )}`}
              >
                {product.label}
              </span>
            )}
          </div>

          <h3 className="text-sm font-semibold text-ink line-clamp-2 mb-3 flex-grow">
            {product.title || 'Fetching product details...'}
          </h3>
        </div>
      </Link>

      {/* Card Footer: Price + Pause/Delete Actions (Outside <Link> so clicks never navigate) */}
      <div className="px-4 pb-4 mt-auto">
        <div className="pt-3 border-t border-border flex items-end justify-between gap-2">
          <div>
            {hasPrice ? (
              <div className="text-xl font-bold text-ink">
                ₹{Number(product.lastPrice).toLocaleString('en-IN')}
              </div>
            ) : (
              <div className="text-sm font-medium text-muted">Checking price...</div>
            )}

            <div className="text-xs text-muted mt-0.5">
              {product.targetPrice
                ? `Target: ₹${Number(product.targetPrice).toLocaleString('en-IN')}`
                : `Last checked ${timeAgo(product.lastCheckedAt)}`}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => toggleScheduleMutation.mutate(!isPaused)}
                  disabled={toggleScheduleMutation.isPending || deleteMutation.isPending}
                  title={isPaused ? 'Resume tracking' : 'Pause tracking'}
                  className={`p-2 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1 ${
                    isPaused
                      ? 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                      : 'border-border text-muted hover:text-ink hover:bg-gray-50'
                  }`}
                >
                  {isPaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={deleteMutation.isPending}
                  title="Delete product"
                  className="p-2 rounded-lg border border-border text-muted hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                <span className="text-[11px] font-semibold text-red-700 mr-1">
                  Delete?
                </span>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                  className="p-1 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
                  title="Confirm delete"
                >
                  {deleteMutation.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleteMutation.isPending}
                  className="p-1 rounded text-red-700 hover:bg-red-100 transition-colors"
                  title="Cancel"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}