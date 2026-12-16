import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-stone-hairline bg-sand/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <p className="font-serif text-lg font-semibold text-forest">
              Densan Farm
            </p>
            <span aria-hidden="true" className="h-6 w-px bg-stone-border" />
            <picture>
              <source srcSet="/densan-emblem.webp" type="image/webp" />
              <img
                src="/densan-emblem.png"
                alt="Densan Farm emblem"
                loading="lazy"
                decoding="async"
                className="h-10 w-auto object-contain"
              />
            </picture>
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            Family-run livestock &amp; clean farm meats · Direct pickup &amp; local delivery
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-ink-muted">
          <a href="/#livestock" className="hover:text-forest">
            Livestock
          </a>
          <a href="/#meats" className="hover:text-forest">
            Meats
          </a>
          <Link to="/livestock" className="hover:text-forest">
            Full Catalog
          </Link>
          <a href="/#about" className="hover:text-forest">
            About
          </a>
          <a href="/#contact" className="hover:text-forest">
            Contact
          </a>
          <Link to="/login" className="text-ink-subtle hover:text-forest">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
