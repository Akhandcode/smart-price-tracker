export default function Footer() {
  return (
    <footer className="bg-footer text-white py-12 mt-16">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8">
        
        {/* Brand Column */}
        <div className="col-span-2">
          <h3 className="text-xl font-bold mb-4 text-brand-50">PriceTracker</h3>
          <p className="text-indigo-200 max-w-sm">
            Track prices across your favorite stores and never overpay again.
          </p>
        </div>

        {/* Links Column 1 */}
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold text-brand-50 mb-2">Product</h4>
          <a href="#" className="text-indigo-200 hover:text-white transition-colors">Dashboard</a>
          <a href="#" className="text-indigo-200 hover:text-white transition-colors">Trending</a>
        </div>

        {/* Links Column 2 */}
        <div className="flex flex-col gap-3">
          <h4 className="font-semibold text-brand-50 mb-2">Legal</h4>
          <a href="#" className="text-indigo-200 hover:text-white transition-colors">Privacy Policy</a>
          <a href="#" className="text-indigo-200 hover:text-white transition-colors">Terms of Service</a>
        </div>
        
      </div>
    </footer>
  );
}