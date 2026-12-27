import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  RefreshCw,
  Pause,
  Play,
  Share2,
  Check,
  Clock,
  BellRing,
  IndianRupee,
  Globe,
  Lock,
  Plus,
} from 'lucide-react';
import {
  refreshProduct,
  updateProductSchedule,
  rearmProductAlert,
  updateProduct,
  shareProduct,
} from '../api/product';

export default function ProductActionPanel({ product }) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const productKeyId = String(product.id);
  const isTracking = product?.isTracking !== false;
  const isPaused = product?.active === false || product?.status === 'PAUSED';
  const checkInterval = product?.checkInterval || 360; // default 6 hours
  const alertTriggered =
    product?.lastNotifiedPrice !== null && product?.lastNotifiedPrice !== undefined;
  const isPublic = Boolean(product?.isPublic);

  const invalidateProductQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['product', productKeyId] });
    queryClient.invalidateQueries({ queryKey: ['product', product.id] });
    queryClient.invalidateQueries({ queryKey: ['product-history', productKeyId] });
    queryClient.invalidateQueries({ queryKey: ['product-insight', productKeyId] });
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  // 1. Refresh Mutation (Check Now)
  const refreshMutation = useMutation({
    mutationFn: () => refreshProduct(product.id),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Price refresh queued. Updating shortly.' });
      invalidateProductQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'Could not queue price refresh.',
      });
    },
  });

  // 2. Schedule & Pause Mutation
  const scheduleMutation = useMutation({
    mutationFn: ({ active, interval }) =>
      updateProductSchedule(product.id, { active, checkInterval: Number(interval) }),
    onSuccess: () => {
      invalidateProductQueries();
    },
  });

  // 3. Re-arm Alert Mutation
  const rearmMutation = useMutation({
    mutationFn: () => rearmProductAlert(product.id),
    onSuccess: () => {
      setFeedback({
        type: 'success',
        text: 'Alert re-armed. You will be notified on future drops.',
      });
      invalidateProductQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'Could not re-arm alert.',
      });
    },
  });

  // 4. Target Price Update Mutation (PATCH /api/products/:id)
  const targetMutation = useMutation({
    mutationFn: (nextTarget) => updateProduct(product.id, { targetPrice: Number(nextTarget) }),
    onSuccess: () => {
      setEditingTarget(false);
      setFeedback({ type: 'success', text: 'Target price updated.' });
      invalidateProductQueries();
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'Could not update target price.',
      });
    },
  });

  // 5. Public Share Mutation (PATCH /api/products/:id/share)
  const shareMutation = useMutation({
    mutationFn: ({ nextPublic, copyLink }) =>
      shareProduct(product.id, { isPublic: nextPublic }).then((res) => ({
        ...res,
        copyLink,
      })),
    onSuccess: (res) => {
      invalidateProductQueries();
      if (res.copyLink && res.shareSlug) {
        const shareUrl = `${window.location.origin}/share/${res.shareSlug}`;
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setFeedback({ type: 'success', text: 'Public share link enabled & copied to clipboard.' });
        setTimeout(() => setCopied(false), 2000);
      } else {
        setFeedback({
          type: 'success',
          text: res.isPublic ? 'Public sharing enabled.' : 'Public sharing disabled.',
        });
      }
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'Could not update share settings.',
      });
    },
  });

  const handleIntervalChange = (e) => {
    scheduleMutation.mutate({ active: !isPaused, interval: e.target.value });
  };

  const handleTogglePause = () => {
    scheduleMutation.mutate({ active: isPaused, interval: checkInterval });
  };

  const handleShareCopy = () => {
    if (isPublic && product.shareSlug) {
      const shareUrl = `${window.location.origin}/share/${product.shareSlug}`;
      navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setFeedback({ type: 'success', text: 'Public share link copied to clipboard.' });
      setTimeout(() => setCopied(false), 2000);
      return;
    }
    shareMutation.mutate({ nextPublic: true, copyLink: true });
  };

  const handleTargetSave = (e) => {
    e.preventDefault();
    const numeric = Number(targetInput);
    if (Number.isNaN(numeric) || numeric <= 0) {
      setFeedback({ type: 'error', text: 'Enter a valid target price greater than 0.' });
      return;
    }
    targetMutation.mutate(numeric);
  };

  if (!isTracking) {
    return (
      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-ink">Not in Your Watchlist Yet</h3>
          <p className="text-xs text-muted mt-1">
            You can view its full price history below. Start tracking to set a target price and receive drop alerts.
          </p>
        </div>
        <Link
          to={`/products/new?url=${encodeURIComponent(product.url || '')}`}
          className="inline-flex items-center justify-center gap-2 bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors shrink-0 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Track This Product</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-border rounded-2xl p-6 shadow-sm mb-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-bold text-ink">Tracking Controls &amp; Actions</h3>

        <div className="flex flex-wrap items-center gap-2">
          {alertTriggered && (
            <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              Alert triggered at ₹{Number(product.lastNotifiedPrice).toLocaleString('en-IN')}
            </span>
          )}

          <button
            type="button"
            onClick={() => shareMutation.mutate({ nextPublic: !isPublic, copyLink: false })}
            disabled={shareMutation.isPending}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors ${
              isPublic
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                : 'bg-gray-50 text-muted border-border hover:text-ink'
            }`}
            title="Toggle public deal page visibility"
          >
            {isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            <span>{isPublic ? 'Public Link On' : 'Private'}</span>
          </button>

          {!editingTarget ? (
            <button
              type="button"
              onClick={() => {
                setTargetInput(product?.targetPrice ? String(product.targetPrice) : '');
                setEditingTarget(true);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 bg-brand-50 border border-indigo-200 px-2.5 py-1 rounded-full hover:bg-brand-100 transition-colors"
            >
              <IndianRupee className="w-3 h-3" />
              <span>Edit Target</span>
            </button>
          ) : null}
        </div>
      </div>

      {editingTarget && (
        <form
          onSubmit={handleTargetSave}
          className="mb-4 p-3 rounded-xl bg-surface border border-border flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-semibold text-ink">Target Price (₹):</span>
          <input
            type="number"
            min="1"
            step="any"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            disabled={targetMutation.isPending}
            className="w-36 px-3 py-1.5 text-xs rounded-lg border border-border bg-white text-ink focus:outline-none focus:border-brand-700"
          />
          <button
            type="submit"
            disabled={targetMutation.isPending}
            className="bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-60"
          >
            {targetMutation.isPending ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => setEditingTarget(false)}
            className="text-xs font-medium text-muted hover:text-ink px-2 py-1.5"
          >
            Cancel
          </button>
        </form>
      )}

      {feedback && (
        <div
          className={`mb-4 rounded-lg border px-3 py-2 text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
        {/* 1. Check Now Button */}
        <button
          type="button"
          onClick={() => refreshMutation.mutate()}
          disabled={refreshMutation.isPending}
          className="inline-flex items-center justify-center gap-2 bg-brand-700 text-white font-medium px-4 py-2.5 rounded-xl hover:bg-brand-800 transition-colors disabled:opacity-50 text-xs shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
          <span>{refreshMutation.isPending ? 'Checking Price...' : 'Check Price Now'}</span>
        </button>

        {/* 2. Re-arm Alert Button */}
        <button
          type="button"
          onClick={() => rearmMutation.mutate()}
          disabled={rearmMutation.isPending || !alertTriggered}
          title={
            alertTriggered
              ? 'Reset notification lock so you get alerted on future price drops'
              : 'Alert is already armed and waiting for a price drop'
          }
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-ink hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <BellRing className={`w-3.5 h-3.5 ${rearmMutation.isPending ? 'animate-pulse' : ''}`} />
          <span>
            {rearmMutation.isPending
              ? 'Re-arming...'
              : alertTriggered
              ? 'Re-arm Alert'
              : 'Alert Armed'}
          </span>
        </button>

        {/* 3. Schedule Interval Selector */}
        <div className="flex items-center gap-2 bg-gray-50 border border-border px-3 py-2 rounded-xl">
          <Clock className="w-4 h-4 text-muted flex-shrink-0" />
          <span className="text-xs text-muted font-medium whitespace-nowrap">Frequency:</span>
          <select
            value={checkInterval}
            onChange={handleIntervalChange}
            disabled={scheduleMutation.isPending}
            className="bg-transparent text-xs font-semibold text-ink focus:outline-none w-full cursor-pointer"
          >
            <option value="60">Every 1 Hour</option>
            <option value="360">Every 6 Hours</option>
            <option value="720">Every 12 Hours</option>
            <option value="1440">Every 24 Hours</option>
          </select>
        </div>

        {/* 4. Pause & Share Action Group */}
        <div className="flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={handleTogglePause}
            disabled={scheduleMutation.isPending}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
              isPaused
                ? 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                : 'border-border text-muted hover:text-ink hover:bg-gray-50'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareCopy}
            disabled={shareMutation.isPending}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-semibold text-muted hover:text-ink hover:bg-gray-50 transition-colors"
            title="Enable & Copy Public Share Link"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Share'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
