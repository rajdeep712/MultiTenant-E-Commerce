
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Store, ShoppingCart, Search } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/stores/cart";

const navLinks = [
  { label: "Home", to: "/" },
  { label: "Products", to: "/products" },
  { label: "Account", to: "/account" },
];

export default function Navbar() {
  const count = useCart((s) => s.count());
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const isActive = (to: string) => {
    if (to === "/") return pathname === "/";
    return pathname.startsWith(to);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery("");
    }
  };

  return (
    <div className="flex justify-center px-4 pt-4 pb-2">
      <header className="w-[min(94%,1100px)] rounded-full border border-border bg-white/95 px-6 py-2.5 shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#043b3b] text-[#2dc088]">
              <Store className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#043b3b]">Marketly</span>
          </Link>

          {/* Search Bar - Center */}
          <form onSubmit={handleSearch} className="relative flex-1 max-w-xs">
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-gray-300 bg-white px-4 py-1.5 pl-8 text-sm focus:outline-none focus:ring-2 focus:ring-[#2dc088]"
            />
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          </form>

          {/* Navigation - Right */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((n) => (
              <Link
                key={n.label}
                to={n.to}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  isActive(n.to)
                    ? "bg-[#ccfbc3]/50 text-[#043b3b]"
                    : "text-[#224c44] hover:bg-[#ccfbc3]/30"
                }`}
              >
                {n.label}
              </Link>
            ))}
            <Link
              to="/products"
              className="relative ml-3 flex items-center gap-1.5 rounded-full bg-[#043b3b] px-4 py-1.5 text-sm font-medium text-white"
            >
              <ShoppingCart className="h-4 w-4" />
              Cart
              {count > 0 && (
                <span className="ml-1 rounded-full bg-[#2dc088] px-1.5 text-xs font-bold text-[#043b3b]">
                  {count}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>
    </div>
  );
}
