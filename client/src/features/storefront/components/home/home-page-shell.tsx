import type { ReactNode } from "react";

/**
 * Shared home page layout shell: centered marketplace width, vertical rhythm,
 * and overflow clipping so horizontal shelves do not scroll the page on mobile.
 */
export function HomePageShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-10 overflow-x-clip px-4 py-6 sm:space-y-12 sm:px-6 sm:py-8">
      {children}
    </div>
  );
}
