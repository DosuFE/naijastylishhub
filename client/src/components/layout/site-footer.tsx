import Link from "next/link";

import { getVisibleFooterSections } from "@/components/layout/footer-links";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  const footerSections = getVisibleFooterSections();

  return (
    <footer className="mt-4 border-t border-border bg-card">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5"
        >
          {footerSections.map((section) => (
            <div key={section.title}>
              <h2 className="text-sm font-semibold">{section.title}</h2>
              <ul className="mt-3 space-y-2">
                {section.links.map((link) => (
                  <li key={`${section.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-primary hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-10 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="bg-brand-gradient grid size-8 place-items-center rounded-lg text-xs font-bold text-white">
              {siteConfig.shortName}
            </span>
            <span className="font-display text-base font-semibold tracking-tight">
              NaijaStyle<span className="text-primary">Hub</span>
            </span>
          </Link>

          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} {siteConfig.name}. Prices in Naira
            (₦), inclusive of VAT where applicable.
          </p>
        </div>
      </div>
    </footer>
  );
}
