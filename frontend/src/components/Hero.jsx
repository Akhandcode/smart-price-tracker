import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import landingImage from '../assets/landingpageimage.png';
import { useAuth } from '../context/useAuth';

export default function Hero() {
  const { token } = useAuth();

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Value Prop & CTAs */}
        <div className="lg:col-span-6 flex flex-col items-start gap-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 border border-indigo-200/80 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Amazon &amp; Flipkart Price Intelligence</span>
          </span>

          <h1 className="text-4xl sm:text-5xl font-extrabold text-ink tracking-tight leading-[1.12]">
            Know when to buy.
            <br />
            <span className="text-brand-700">Not just what it costs.</span>
          </h1>

          <p className="text-base sm:text-lg text-muted max-w-xl leading-relaxed">
            Track prices across your favorite stores, analyze 30-day trends, and get instant alerts the moment a product drops below your target price.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link
              to={token ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold py-3 px-6 rounded-xl shadow-sm transition-colors"
            >
              <span>Start Tracking Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/trending"
              className="inline-flex items-center justify-center bg-white border border-border hover:border-brand-700/40 hover:bg-brand-50/50 text-ink text-sm font-semibold py-3 px-6 rounded-xl transition-colors"
            >
              View Trending
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-muted">
            <span>30-day volatility signals</span>
            <span className="text-border">•</span>
            <span>Cross-store matching</span>
            <span className="text-border">•</span>
            <span>Email, Discord &amp; Telegram alerts</span>
          </div>
        </div>

        {/* Right Column: Framed Analytics Preview Card */}
        <div className="lg:col-span-6 w-full">
          <div className="w-full rounded-2xl border border-border bg-white shadow-md overflow-hidden p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-border/70">
              <div>
                <p className="text-xs font-medium text-muted">30-Day Price History</p>
                <p className="text-sm font-bold text-ink">Automated Drop Detection</p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-positive-50 text-positive-600 border border-emerald-200">
                STRONG BUY
              </span>
            </div>

            <div className="w-full aspect-[2/1] overflow-hidden rounded-xl bg-white">
              <img
                src={landingImage}
                alt="PriceTracker price history curve with price drop alert"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
