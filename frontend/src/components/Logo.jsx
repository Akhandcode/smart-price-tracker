function Logo({ withWordmark = true }) {
  return (
    <div className="flex items-center gap-2">
      {/* 1. Add your icon here (an <svg> or <img>) */}
      <div className="w-8 h-8 bg-brand-700 rounded-md flex items-center justify-center text-white">
        PT
      </div>

      {/* 2. Conditionally render the wordmark */}
      {withWordmark && (
        <span className="text-xl font-bold text-ink">PriceTracker</span>
      )}
    </div>
  );
}

export default Logo;