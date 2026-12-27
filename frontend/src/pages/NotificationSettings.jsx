import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Mail,
  MessageSquare,
  Send,
  Globe,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Sparkles,
  UserCog,
} from 'lucide-react';
import {
  createNotificationChannel,
  deleteNotificationChannel,
  testNotificationChannel,
} from '../api/notifications';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useNotificationChannels } from '../hooks/useProducts';

const CHANNEL_CONFIGS = [
  {
    type: 'EMAIL',
    label: 'Email Alerts',
    description: 'Receive price drop alerts directly in your email inbox.',
    placeholder: 'you@example.com',
    icon: Mail,
  },
  {
    type: 'DISCORD',
    label: 'Discord Webhook',
    description: 'Send automated deal embeds to your Discord server channel.',
    placeholder: 'https://discord.com/api/webhooks/123456789/abcdef...',
    icon: MessageSquare,
  },
  {
    type: 'TELEGRAM',
    label: 'Telegram Bot',
    description: 'Receive instant messages via Telegram using your numeric Chat ID.',
    placeholder: 'e.g. 123456789 or -100123456789',
    icon: Send,
  },
  {
    type: 'WEBHOOK',
    label: 'Custom Webhook',
    description: 'Send JSON price drop payloads to any custom HTTPS endpoint.',
    placeholder: 'https://your-api.com/webhook',
    icon: Globe,
  },
];

// Client-side validation for Discord URLs, Telegram Chat IDs, Emails, and Webhooks
function validateChannelInput(type, value) {


  const trimmed = (value || '').trim();
  if (!trimmed) return 'Destination is required.';

  if (type === 'DISCORD') {
    const discordWebhookRegex =
      /^https:\/\/(ptb\.|canary\.)?(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/;
    if (!discordWebhookRegex.test(trimmed)) {
      return 'Invalid Discord Webhook URL. Must match https://discord.com/api/webhooks/{id}/{token}';
    }
  }

  if (type === 'TELEGRAM') {
    const telegramChatIdRegex = /^-?\d{5,15}$/;
    if (!telegramChatIdRegex.test(trimmed)) {
      return 'Invalid Telegram Chat ID. Must be a numeric ID (e.g. 123456789 or -100123456789).';
    }
  }

  if (type === 'EMAIL') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      return 'Please enter a valid email address.';
    }
  }

  if (type === 'WEBHOOK') {
    try {
      const parsed = new URL(trimmed);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return 'Webhook must be a valid http:// or https:// URL.';
      }
    } catch {
      return 'Please enter a valid Webhook URL.';
    }
  }

  return null;
}

const initialRowState = {
  EMAIL: { id: null, destination: '', enabled: false, error: '', success: '' },
  DISCORD: { id: null, destination: '', enabled: false, error: '', success: '' },
  TELEGRAM: { id: null, destination: '', enabled: false, error: '', success: '' },
  WEBHOOK: { id: null, destination: '', enabled: false, error: '', success: '' },
};

function getChannelRows(data) {
  const rows = {
    EMAIL: { ...initialRowState.EMAIL },
    DISCORD: { ...initialRowState.DISCORD },
    TELEGRAM: { ...initialRowState.TELEGRAM },
    WEBHOOK: { ...initialRowState.WEBHOOK },
  };
  const list = Array.isArray(data) ? data : data?.channels || data?.data || [];

  list.forEach((channel) => {
    const type = (channel.type || '').toUpperCase();
    if (rows[type]) {
      rows[type] = {
        id: channel.id,
        destination: channel.destination || '',
        enabled: channel.enabled ?? channel.isActive ?? true,
        error: '',
        success: '',
      };
    }
  });

  return rows;
}

export default function NotificationSettings() {
  useDocumentTitle("Notification Settings");

  const queryClient = useQueryClient();
  const [activeAction, setActiveAction] = useState({ type: null, action: null });
  const { data, isPending } = useNotificationChannels();

  const [rowSnapshot, setRowSnapshot] = useState(() => ({
    data,
    rows: getChannelRows(data),
  }));
  const channelsState =
    rowSnapshot.data === data ? rowSnapshot.rows : getChannelRows(data);
  const setChannelsState = (update) => {
    setRowSnapshot((previous) => {
      const currentRows =
        previous.data === data ? previous.rows : getChannelRows(data);
      const nextRows =
        typeof update === 'function' ? update(currentRows) : update;
      return { data, rows: nextRows };
    });
  };

  // Create / Replace channel using your existing createNotificationChannel + deleteNotificationChannel
  const saveMutation = useMutation({
    mutationFn: async ({ existingId, type, destination }) => {
      if (existingId) {
        await deleteNotificationChannel(existingId);
      }
      return await createNotificationChannel({ type, destination });
    },
    onSuccess: (created, vars) => {
      queryClient.invalidateQueries({ queryKey: ['notification-channels'] });
      setChannelsState((prev) => ({
        ...prev,
        [vars.type]: {
          ...prev[vars.type],
          id: created?.id || prev[vars.type].id,
          enabled: true,
          error: '',
          success: 'Channel saved & enabled!',
        },
      }));
      setActiveAction({ type: null, action: null });
    },
    onError: (err, vars) => {
      setChannelsState((prev) => ({
        ...prev,
        [vars.type]: {
          ...prev[vars.type],
          error: err?.response?.data?.error || err?.response?.data?.message || 'Failed to save channel.',
          success: '',
        },
      }));
      setActiveAction({ type: null, action: null });
    },
  });

  // Delete channel using your existing deleteNotificationChannel(id)
  const deleteMutation = useMutation({
    mutationFn: ({ id }) => deleteNotificationChannel(id),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['notification-channels'] });
      setChannelsState((prev) => ({
        ...prev,
        [vars.type]: {
          id: null,
          destination: '',
          enabled: false,
          error: '',
          success: 'Channel removed.',
        },
      }));
      setActiveAction({ type: null, action: null });
    },
    onError: (err, vars) => {
      setChannelsState((prev) => ({
        ...prev,
        [vars.type]: {
          ...prev[vars.type],
          error: err?.response?.data?.error || 'Failed to delete channel.',
          success: '',
        },
      }));
      setActiveAction({ type: null, action: null });
    },
  });

  // Test channel using your existing testNotificationChannel(id)
  const testMutation = useMutation({
    mutationFn: ({ id }) => testNotificationChannel(id),
    onSuccess: (res, vars) => {
      setChannelsState((prev) => ({
        ...prev,
        [vars.type]: {
          ...prev[vars.type],
          error: '',
          success: res?.message || 'Test alert sent! Check your channel.',
        },
      }));
      setActiveAction({ type: null, action: null });
    },
    onError: (err, vars) => {
      setChannelsState((prev) => ({
        ...prev,
        [vars.type]: {
          ...prev[vars.type],
          error: err?.response?.data?.error || 'Test failed. Please verify the destination.',
          success: '',
        },
      }));
      setActiveAction({ type: null, action: null });
    },
  });

  const updateRowField = (type, field, value) => {
    setChannelsState((prev) => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: value,
        error: '',
        success: '',
      },
    }));
  };

  // Toggle switch handler: if turning ON with valid input, save it; if turning OFF when saved, delete it
  const handleToggleSwitch = (type, checked) => {
    const row = channelsState[type];
    updateRowField(type, 'enabled', checked);

    if (checked && row.destination.trim()) {
      const validationError = validateChannelInput(type, row.destination);
      if (validationError) {
        setChannelsState((prev) => ({
          ...prev,
          [type]: { ...prev[type], enabled: false, error: validationError },
        }));
        return;
      }
      setActiveAction({ type, action: 'save' });
      saveMutation.mutate({
        existingId: row.id,
        type,
        destination: row.destination.trim(),
      });
    } else if (!checked && row.id) {
      setActiveAction({ type, action: 'delete' });
      deleteMutation.mutate({ id: row.id, type });
    }
  };

  const handleSave = (type) => {
    const row = channelsState[type];
    const validationError = validateChannelInput(type, row.destination);
    if (validationError) {
      updateRowField(type, 'error', validationError);
      return;
    }

    setActiveAction({ type, action: 'save' });
    saveMutation.mutate({
      existingId: row.id,
      type,
      destination: row.destination.trim(),
    });
  };

  const handleTest = (type) => {
    const row = channelsState[type];
    if (!row.id) {
      updateRowField(type, 'error', 'Please click Save first before sending a test alert.');
      return;
    }

    setActiveAction({ type, action: 'test' });
    testMutation.mutate({ id: row.id, type });
  };

  const handleDelete = (type) => {
    const row = channelsState[type];
    if (!row.id) {
      setChannelsState((prev) => ({
        ...prev,
        [type]: { id: null, destination: '', enabled: false, error: '', success: '' },
      }));
      return;
    }

    setActiveAction({ type, action: 'delete' });
    deleteMutation.mutate({ id: row.id, type });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-16">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-brand-50 text-brand-700 px-3 py-1 rounded-full text-xs font-semibold mb-2 border border-brand-100">
            <Bell className="w-3.5 h-3.5" />
            <span>Alert Channels</span>
          </div>
          <h1 className="text-2xl font-bold text-ink">Notification Settings</h1>
          <p className="text-sm text-muted mt-1">
            Configure where you want to receive price drop alerts when your tracked products hit target price.
          </p>
        </div>

        <div className="inline-flex bg-white border border-border rounded-xl p-1 self-start">
          <Link
            to="/settings/profile"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-muted hover:text-ink transition-colors"
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>Profile</span>
          </Link>
          <Link
            to="/settings/notifications"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-brand-700 text-white"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notifications</span>
          </Link>
        </div>
      </div>

      {isPending ? (
        <div className="bg-white border border-border rounded-2xl p-12 flex items-center justify-center text-muted">
          <Loader2 className="w-5 h-5 animate-spin text-brand-700 mr-2" />
          <span className="text-sm">Loading notification channels...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {CHANNEL_CONFIGS.map(({ type, label, description, placeholder, icon: Icon }) => {
            const row = channelsState[type];
            const isSaving = activeAction.type === type && activeAction.action === 'save';
            const isTesting = activeAction.type === type && activeAction.action === 'test';
            const isDeleting = activeAction.type === type && activeAction.action === 'delete';

            return (
              <div
                key={type}
                className="bg-white border border-border rounded-2xl p-6 shadow-sm"
              >
                {/* Top Row: Icon, Label, Status Badge & Enable Switch */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 border border-brand-100">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-ink">{label}</h3>
                        {row.id && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5">{description}</p>
                    </div>
                  </div>

                  {/* Enable Switch */}
                  <label className="inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={row.enabled}
                      onChange={(e) => handleToggleSwitch(type, e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all relative peer-checked:bg-brand-700" />
                    <span className="ml-2.5 text-xs font-semibold text-ink">
                      {row.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </label>
                </div>

                {/* Input + Save / Test / Delete Buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="text"
                    placeholder={placeholder}
                    value={row.destination}
                    onChange={(e) => updateRowField(type, 'destination', e.target.value)}
                    className={`flex-1 bg-gray-50 border rounded-xl px-4 py-2.5 text-sm text-ink focus:outline-none focus:bg-white transition-colors ${
                      row.error
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-border focus:border-brand-700'
                    }`}
                  />

                  <div className="flex items-center gap-2">
                    {/* Save / Update Button */}
                    <button
                      type="button"
                      onClick={() => handleSave(type)}
                      disabled={isSaving}
                      className="bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors inline-flex items-center gap-1.5"
                    >
                      {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      <span>{row.id ? 'Update' : 'Save'}</span>
                    </button>

                    {/* Test Button (Uses your testNotificationChannel(id)) */}
                    <button
                      type="button"
                      onClick={() => handleTest(type)}
                      disabled={isTesting || !row.id}
                      title={!row.id ? 'Save channel first to test' : 'Send test alert'}
                      className="border border-border hover:bg-gray-50 disabled:opacity-40 text-ink text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-colors inline-flex items-center gap-1.5"
                    >
                      {isTesting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-700" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-brand-700" />
                      )}
                      <span>Test</span>
                    </button>

                    {/* Delete Button */}
                    {(row.id || row.destination) && (
                      <button
                        type="button"
                        onClick={() => handleDelete(type)}
                        disabled={isDeleting}
                        className="border border-red-200 bg-red-50/60 hover:bg-red-100 text-red-600 p-2.5 rounded-xl transition-colors"
                        title="Delete Channel"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Validation Error or Success Status */}
                {row.error && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{row.error}</span>
                  </div>
                )}

                {row.success && !row.error && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{row.success}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}