import Link from "next/link";

const suggestions = [
  { label: "All categories", href: "/categories" },
  { label: "Product brands", href: "/brands" },
  { label: "Designer storefronts", href: "/designers" },
  { label: "Sell with us", href: "/sell" },
];

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-display text-6xl font-bold text-brand-gradient">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold">
        We could not find that page
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The link may be out of date, or the page may not have launched yet.
      </p>

      <ul className="mt-8 flex flex-wrap justify-center gap-3">
        {suggestions.map((suggestion) => (
          <li key={suggestion.href}>
            <Link
              href={suggestion.href}
              className="inline-flex rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-brand-300 hover:text-primary"
            >
              {suggestion.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
