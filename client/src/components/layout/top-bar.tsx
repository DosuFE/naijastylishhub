import Link from "next/link";

import { TopBarAuth } from "@/features/auth/components/top-bar-auth";
import { topBarLeftLinks, topBarRightLinks } from "@/components/layout/top-bar-links";

export function TopBar() {
  return (
    <div className="border-b border-border bg-card text-xs">
      <div className="mx-auto flex h-9 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
        <TopBarAuth />

        <nav aria-label="Secondary" className="hidden items-center gap-4 lg:flex">
          {topBarLeftLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-primary hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <nav aria-label="Account" className="ml-auto flex items-center gap-4">
          {topBarRightLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                link.emphasis
                  ? "font-semibold text-primary hover:underline"
                  : "text-muted-foreground hover:text-primary hover:underline"
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
