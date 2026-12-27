import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Link as LinkIcon, IndianRupee, AlertCircle, Loader2 } from 'lucide-react';
import { createProduct } from '../api/product';

export default function AddProduct() {
  const location = useLocation();
  const [url, setUrl] = useState(() => {
    const params = new URLSearchParams(location.search);
    return location.state?.prefilledUrl || params.get('url') || '';
  });
  const [targetPrice, setTargetPrice] = useState('');
  const [checkInterval, setCheckInterval] = useState('360');
  const [fieldErrors, setFieldErrors] = useState({});

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // React Query Mutation for POST /api/products
  const mutation = useMutation({
    mutationFn: createProduct,
   onSuccess: (response) => {
  queryClient.invalidateQueries({ queryKey: ['products'] });
  
  // Extract the new product ID from the response
  const newId = response?.id || response?.data?.id || response?.product?.id;

  if (newId) {
    navigate(`/products/${newId}`); // Go straight to the detail page
  } else {
    navigate('/dashboard'); // Fallback
  }
}
  });

  const getServerErrorMessage = () => {
    if (!mutation.isError) return '';

    const status = mutation.error?.response?.status;
    const data = mutation.error?.response?.data;

    // 1. Direct message from backend ({ error: "..." } or { message: "..." })
    const backendMessage =
      data?.error ||
      data?.message ||
      (Array.isArray(data?.errors) ? data.errors[0]?.msg || data.errors[0] : null);

    if (backendMessage) return backendMessage;

    // 2. Fallback messages by HTTP status code
    if (status === 400) return 'Invalid product URL or request rejected by security checks.';
    if (status === 409) return 'You are already tracking this product.';
    if (status === 429) return 'Too many requests. Please wait a moment and try again.';

    return 'Could not add product. Please check your connection and try again.';
  };

  const validate = () => {
    const errors = {};
    const trimmedUrl = url.trim();
    const numericPrice = Number(targetPrice);

    if (!trimmedUrl) {
      errors.url = 'Product URL is required.';
    } else if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      errors.url = 'URL must start with http:// or https://';
    }

    if (!targetPrice) {
      errors.targetPrice = 'Target price is required.';
    } else if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      errors.targetPrice = 'Target price must be a positive number greater than 0.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    // Fire the POST /api/products request!
    mutation.mutate({
      url: url.trim(),
      targetPrice: Number(targetPrice),
      checkInterval: Number(checkInterval),
    });
  };

  // Extract backend error message if the server rejects the URL (e.g., 400 "Host not supported")
  const serverError = getServerErrorMessage();

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10">
      {/* Back to Dashboard Link */}
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to dashboard
      </Link>

      {/* Form Card */}
      <div className="bg-white border border-border rounded-xl p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-ink">Track a new product</h1>
        <p className="text-sm text-muted mt-1 mb-6">
          Paste an Amazon or Flipkart product link and set the price you want to pay.
        </p>

        {serverError && (
          <div className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Product URL Field */}
          <div>
            <label htmlFor="product-url" className="block text-sm font-medium text-ink mb-1.5">
              Product URL
            </label>
            <div className="relative">
              <LinkIcon className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="product-url"
                type="url"
                disabled={mutation.isPending}
                placeholder="https://www.amazon.in/dp/B0FDL3VZR8"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (fieldErrors.url) setFieldErrors((prev) => ({ ...prev, url: '' }));
                  if (mutation.isError) mutation.reset();
                }}
                className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border bg-white text-ink focus:outline-none focus:ring-2 transition-all disabled:bg-gray-50 disabled:text-muted ${
                  fieldErrors.url
                    ? 'border-red-400 focus:ring-red-100'
                    : 'border-border focus:border-brand-700 focus:ring-brand-50'
                }`}
              />
            </div>
            {fieldErrors.url ? (
              <p className="text-xs text-red-600 mt-1.5">{fieldErrors.url}</p>
            ) : (
              <p className="text-xs text-muted mt-1.5">
                Supported stores: Amazon India, Flipkart
              </p>
            )}
          </div>

          {/* Target Price Field */}
          <div>
            <label htmlFor="target-price" className="block text-sm font-medium text-ink mb-1.5">
              Target Price (₹)
            </label>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="target-price"
                type="number"
                min="1"
                step="any"
                disabled={mutation.isPending}
                placeholder="e.g. 2499"
                value={targetPrice}
                onChange={(e) => {
                  setTargetPrice(e.target.value);
                  if (fieldErrors.targetPrice) {
                    setFieldErrors((prev) => ({ ...prev, targetPrice: '' }));
                  }
                }}
                className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border bg-white text-ink focus:outline-none focus:ring-2 transition-all disabled:bg-gray-50 disabled:text-muted ${
                  fieldErrors.targetPrice
                    ? 'border-red-400 focus:ring-red-100'
                    : 'border-border focus:border-brand-700 focus:ring-brand-50'
                }`}
              />
            </div>
            {fieldErrors.targetPrice ? (
              <p className="text-xs text-red-600 mt-1.5">{fieldErrors.targetPrice}</p>
            ) : (
              <p className="text-xs text-muted mt-1.5">
                We&apos;ll alert you as soon as the price drops to or below this amount.
              </p>
            )}
          </div>

          {/* Check Frequency Field */}
          <div>
            <label htmlFor="check-interval" className="block text-sm font-medium text-ink mb-1.5">
              Check Frequency
            </label>
            <select
              id="check-interval"
              disabled={mutation.isPending}
              value={checkInterval}
              onChange={(e) => setCheckInterval(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-border bg-white text-ink focus:outline-none focus:ring-2 focus:border-brand-700 focus:ring-brand-50 disabled:bg-gray-50 disabled:text-muted"
            >
              <option value="60">Every 1 Hour</option>
              <option value="360">Every 6 Hours (Default)</option>
              <option value="720">Every 12 Hours</option>
              <option value="1440">Every 24 Hours</option>
            </select>
            <p className="text-xs text-muted mt-1.5">
              How often the background scraper checks this product&apos;s price.
            </p>
          </div>

          {/* Submit Button */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <Link
              to="/dashboard"
              className="px-4 py-2.5 text-sm font-medium text-muted hover:text-ink rounded-lg transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors flex items-center gap-2"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Adding...
                </>
              ) : (
                'Start tracking'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}