import { BellRing, TrendingDown, ArrowLeftRight } from 'lucide-react';
import Hero from '../components/Hero';

const FEATURES = [
  {
    icon: TrendingDown,
    title: 'Buy vs. Wait Intelligence',
    description:
      'Analyze 30-day rolling averages, volatility scores, and all-time lows before you spend.',
    badge: 'STRONG BUY',
    badgeClass: 'bg-positive-50 text-positive-600 border-emerald-200',
  },
  {
    icon: ArrowLeftRight,
    title: 'Cross-Store Matching',
    description:
      'Automatically compare identical products across Amazon and Flipkart so you never miss a better listing.',
    badge: 'AMAZON • FLIPKART',
    badgeClass: 'bg-brand-50 text-brand-700 border-indigo-200',
  },
  {
    icon: BellRing,
    title: 'Instant Multi-Channel Alerts',
    description:
      'Get notified the moment prices drop below your target via Email, Discord, Telegram, or Webhooks.',
    badge: 'REAL-TIME',
    badgeClass: 'bg-caution-50 text-caution-600 border-amber-200',
  },
];

export default function Landing() {
  return (
    <div className="bg-surface">
      <Hero />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 border-t border-border/70">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 mb-2">
            Why PriceTracker
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Built to catch real drops, not fake discounts.
          </h2>
          <p className="text-sm sm:text-base text-muted mt-2">
            Everything you need to monitor price history, spot all-time lows, and get alerted automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="bg-white border border-border rounded-2xl p-6 shadow-sm hover:border-brand-700/40 transition-colors flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${feature.badgeClass}`}
                  >
                    {feature.badge}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-ink mb-1.5">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
