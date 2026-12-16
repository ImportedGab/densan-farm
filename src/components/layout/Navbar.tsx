import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const NAV_LINKS = [
  { label: "Livestock", href: "/#livestock" },
  { label: "Meats", href: "/#meats" },
  { label: "About", href: "/#about" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-stone-hairline bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 sm:gap-3.5"
        >
          <span className="font-serif text-lg font-semibold tracking-tight text-forest sm:text-xl">
            Densan Farm
          </span>
          <span
            aria-hidden="true"
            className="h-6 w-px bg-stone-border sm:h-7"
          />
          <picture>
            <source srcSet="/densan-emblem.webp" type="image/webp" />
            <img
              src="/densan-emblem.png"
              alt="Densan Farm emblem"
              decoding="async"
              className="h-9 w-auto object-contain sm:h-11"
            />
          </picture>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) =>
            item.href.startsWith("/#") ? (
              <a
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-ink-muted transition-colors hover:text-forest"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                to={item.href}
                className="text-sm font-medium text-ink-muted transition-colors hover:text-forest"
              >
                {item.label}
              </Link>
            )
          )}
          <a href="/#contact" className={buttonVariants({ size: "sm" })}>
            Inquire
          </a>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md text-ink-muted hover:bg-sand/60 hover:text-ink md:hidden"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          className="border-t border-stone-hairline bg-cream px-4 py-4 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) =>
              item.href.startsWith("/#") ? (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-base font-medium text-ink hover:text-forest"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-base font-medium text-ink hover:text-forest"
                >
                  {item.label}
                </Link>
              )
            )}
            <Link
              to="/livestock"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-base font-medium text-ink hover:text-forest"
            >
              Full Catalog
            </Link>
            <a
              href="/#contact"
              onClick={() => setMobileOpen(false)}
              className={buttonVariants({ className: "mt-1 w-full" })}
            >
              Inquire / Order
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
