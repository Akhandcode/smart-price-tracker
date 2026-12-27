import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Package,
  PiggyBank,
  ShieldAlert,
  Trash2,
  UserCog,
} from 'lucide-react';
import { changePassword, deleteAccount, getMe } from '../api/auth';
import { useAuth } from '../context/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function ProfileSettings() {
  useDocumentTitle('Profile Settings');

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const { data: profile, isPending: isProfilePending } = useQuery({
    queryKey: ['auth-me'],
    queryFn: getMe,
    initialData: user || undefined,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const passwordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: (data) => {
      setPasswordFeedback({
        type: 'success',
        text: data?.message || 'Password updated successfully.',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err) => {
      const msg =
        err?.response?.data?.details?.[0]?.message ||
        err?.response?.data?.error ||
        'Could not update password.';
      setPasswordFeedback({ type: 'error', text: msg });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      logout();
      navigate('/');
    },
    onError: (err) => {
      setDeleteError(
        err?.response?.data?.details?.[0]?.message ||
          err?.response?.data?.error ||
          'Could not delete account.'
      );
    },
  });

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (!currentPassword) {
      setPasswordFeedback({ type: 'error', text: 'Current password is required.' });
      return;
    }
    if (newPassword.length < 5) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password must be at least 5 characters long.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }

    passwordMutation.mutate({ currentPassword, newPassword });
  };

  const handleDeleteSubmit = (e) => {
    e.preventDefault();
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Please enter your password to confirm.');
      return;
    }
    deleteMutation.mutate({ password: deletePassword });
  };

  const email = profile?.email || user?.email || '';
  const initial = email ? email.charAt(0).toUpperCase() : 'U';
  const joinedLabel = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Active member';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Header & Settings Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Account Settings</h1>
          <p className="text-sm text-muted mt-1">
            Manage your profile details, security credentials, and alert preferences.
          </p>
        </div>

        <div className="inline-flex bg-white border border-border rounded-xl p-1 self-start">
          <Link
            to="/settings/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-brand-700 text-white"
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>Profile</span>
          </Link>
          <Link
            to="/settings/notifications"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-muted hover:text-ink transition-colors"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notifications</span>
          </Link>
        </div>
      </div>

      {/* 1. Account Overview Card */}
      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-700 text-white text-xl font-bold flex items-center justify-center shrink-0">
              {initial}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted" />
                <span className="text-base font-bold text-ink">{email || 'Loading...'}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted mt-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>Member since {joinedLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/settings/notifications"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-indigo-200 px-3.5 py-2 rounded-xl transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Manage Alerts</span>
            </Link>
            <Link
              to="/savings"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink bg-surface hover:bg-gray-100 border border-border px-3.5 py-2 rounded-xl transition-colors"
            >
              <PiggyBank className="w-3.5 h-3.5 text-muted" />
              <span>View Savings</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5">
          <div className="rounded-xl bg-surface border border-border p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted font-medium">Tracked Products</p>
              <p className="text-lg font-bold text-ink">
                {isProfilePending && profile?.trackedCount == null
                  ? '—'
                  : profile?.trackedCount ?? 0}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-surface border border-border p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-positive-50 text-positive-600 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-muted font-medium">Notification Channels</p>
              <p className="text-lg font-bold text-ink">
                {isProfilePending && profile?.channelCount == null
                  ? '—'
                  : profile?.channelCount ?? 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Change Password Card */}
      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-1">
          <KeyRound className="w-4 h-4 text-brand-700" />
          <h2 className="text-base font-bold text-ink">Change Password</h2>
        </div>
        <p className="text-xs text-muted mb-5">
          Update your password to keep your account and price alerts secure.
        </p>

        {passwordFeedback && (
          <div
            className={`mb-5 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              passwordFeedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {passwordFeedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{passwordFeedback.text}</span>
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
          <div>
            <label htmlFor="current-password" className="block text-xs font-semibold text-ink mb-1.5">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={passwordMutation.isPending}
              placeholder="Enter current password"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border bg-white text-ink focus:outline-none focus:ring-2 focus:ring-brand-50 focus:border-brand-700"
            />
          </div>

          <div>
            <label htmlFor="new-password" className="block text-xs font-semibold text-ink mb-1.5">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={passwordMutation.isPending}
              placeholder="Minimum 5 characters"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border bg-white text-ink focus:outline-none focus:ring-2 focus:ring-brand-50 focus:border-brand-700"
            />
          </div>

          <div>
            <label htmlFor="confirm-password" className="block text-xs font-semibold text-ink mb-1.5">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={passwordMutation.isPending}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-border bg-white text-ink focus:outline-none focus:ring-2 focus:ring-brand-50 focus:border-brand-700"
            />
          </div>

          <button
            type="submit"
            disabled={passwordMutation.isPending}
            className="inline-flex items-center gap-2 bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            {passwordMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{passwordMutation.isPending ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </div>

      {/* 3. Danger Zone */}
      <div className="bg-white border border-red-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 text-red-700 mb-1">
          <ShieldAlert className="w-4 h-4" />
          <h2 className="text-base font-bold">Danger Zone</h2>
        </div>
        <p className="text-xs text-muted mb-4">
          Permanently delete your account, price alerts, savings logs, and notification channels.
        </p>

        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account</span>
          </button>
        ) : (
          <form onSubmit={handleDeleteSubmit} className="space-y-3 max-w-md bg-red-50/70 border border-red-200 rounded-xl p-4">
            <p className="text-xs font-medium text-red-800">
              This action cannot be undone. Enter your password to confirm deletion.
            </p>
            {deleteError && (
              <p className="text-xs font-medium text-red-700">{deleteError}</p>
            )}
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              disabled={deleteMutation.isPending}
              placeholder="Enter your password"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-red-200 bg-white text-ink focus:outline-none focus:ring-2 focus:ring-red-100"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={deleteMutation.isPending}
                className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-colors"
              >
                {deleteMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleteMutation.isPending ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword('');
                  setDeleteError('');
                }}
                className="text-xs font-medium text-muted hover:text-ink px-3 py-2"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
