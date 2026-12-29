import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#1E1617] text-stone-300 border-t border-stone-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-lg bg-[#B84A62] flex items-center justify-center text-white">
              ✨
            </span>
            <span className="text-xl font-bold text-white">
              saty-<span className="text-[#E07A90]">salon</span>
            </span>
          </div>
          <p className="text-sm text-stone-400 leading-relaxed">
            India&apos;s trusted two-sided marketplace connecting customers with
            verified home beauticians and top-rated salon professionals.
          </p>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">
            Explore
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/partners" className="hover:text-white transition">
                Browse Salons
              </Link>
            </li>
            <li>
              <Link href="/partners?serviceType=home" className="hover:text-white transition">
                Home Beauty Services
              </Link>
            </li>
            <li>
              <Link href="/partners?sortBy=points" className="hover:text-white transition">
                Top-Ranked Partners
              </Link>
            </li>
            <li>
              <Link href="/customer" className="hover:text-white transition">
                My Appointments
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">
            For Partners
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/register-provider" className="hover:text-white transition">
                Register as Partner
              </Link>
            </li>
            <li>
              <Link href="/login-provider" className="hover:text-white transition">
                Partner Login
              </Link>
            </li>
            <li>
              <Link href="/partner" className="hover:text-white transition">
                Partner Dashboard
              </Link>
            </li>
            <li>
              <Link href="/super-admin-login" className="hover:text-white transition">
                Super Admin Panel
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">
            Policies & Info
          </h4>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/privacy-policy" className="hover:text-white transition">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms-and-conditions" className="hover:text-white transition">
                Terms & Conditions
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="hover:text-white transition">
                Cancellation Policy
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white transition">
                Contact Support
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800 py-4 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} saty-salon Marketplace. All rights reserved.
      </div>
    </footer>
  );
}
