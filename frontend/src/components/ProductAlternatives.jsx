import { useQuery } from '@tanstack/react-query';
import { ExternalLink, ShoppingBag, Loader2 } from 'lucide-react';
import { getProductAlternatives } from '../api/product';

export default function ProductAlternatives({ productId }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ['product-alternatives', productId],
    queryFn: () => getProductAlternatives(productId),
  });

  const alternatives = data?.alternatives || [];

  if (isPending) {
    return (
      <div className="bg-white border border-border rounded-2xl p-6 flex items-center justify-center h-32 shadow-sm">
        <Loader2 className="w-5 h-5 animate-spin text-brand-700 mr-2" />
        <span className="text-sm text-muted">Searching other stores...</span>
      </div>
    );
  }

  if (isError || alternatives.length === 0) {
    return null; // Hide section cleanly if no alternatives found
  }

  return (
    <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <ShoppingBag className="w-4 h-4 text-brand-700" />
        <h3 className="text-base font-bold text-ink">Alternative Store Offers</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {alternatives.map((alt, index) => (
          <div
            key={index}
            className="border border-border rounded-xl p-4 flex flex-col justify-between hover:border-brand-700 transition-colors bg-gray-50/50"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted bg-gray-200 px-2 py-0.5 rounded">
                  {alt.site || 'Store'}
                </span>
                {typeof alt.confidenceScore === 'number' && (
                  <span className="text-[10px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full">
                    {Math.round(alt.confidenceScore * 100)}% match
                  </span>
                )}
              </div>
              <h4 className="text-xs font-semibold text-ink line-clamp-2 mt-2 mb-3">
                {alt.title || 'Alternative product listing'}
              </h4>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border mt-auto">
              <span className="text-base font-extrabold text-ink">
                {alt.price ? `₹${Number(alt.price).toLocaleString('en-IN')}` : 'Check price'}
              </span>

              {alt.url && (
                <a
                  href={alt.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 bg-brand-50 px-2.5 py-1 rounded-lg border border-brand-100 transition-colors"
                >
                  <span>Visit</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}