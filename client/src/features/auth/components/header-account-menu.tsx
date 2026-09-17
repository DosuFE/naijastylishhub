"use client";

import { LogOut } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/hooks/use-auth-context";
import { useLogout, useProfile } from "@/features/auth/hooks/use-auth";
import {
  getProfileInitials,
  handleAccountSignOut,
  resolveHeaderAuthPresentation,
} from "@/features/auth/lib/profile-display";
import { cn } from "@/lib/utils";

function AccountMenuTrigger({
  presentation,
  profile,
  compact = false,
}: {
  presentation: ReturnType<typeof resolveHeaderAuthPresentation>;
  profile: ReturnType<typeof useProfile>["data"];
  compact?: boolean;
}) {
  if (presentation.kind === "authenticated-loading") {
    return (
      <span
        className={cn(
          "animate-pulse rounded-lg bg-muted",
          compact ? "size-10" : "h-9 w-24",
        )}
        aria-hidden
      />
    );
  }

  const label =
    presentation.kind === "authenticated-profile"
      ? presentation.displayName
      : "Account";

  const initials = getProfileInitials(profile);

  return (
    <>
      <span className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary">
        {initials}
      </span>
      {!compact && (
        <span className="hidden max-w-[8rem] truncate text-sm font-medium sm:inline">
          {label}
        </span>
      )}
    </>
  );
}

export function HeaderAccountMenu({ compact = false }: { compact?: boolean }) {
  const { isAuthenticated } = useAuth();
  const profileQuery = useProfile();
  const logout = useLogout();

  if (!isAuthenticated) {
    return null;
  }

  const presentation = resolveHeaderAuthPresentation({
    isAuthenticated,
    profile: profileQuery.data,
    isProfileLoading: profileQuery.isLoading,
    isProfileError: profileQuery.isError,
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className={cn(
          "inline-flex items-center gap-2 rounded-lg px-1.5 py-1 text-foreground transition-colors hover:bg-secondary",
          compact && "px-1",
        )}
      >
        <AccountMenuTrigger
          presentation={presentation}
          profile={profileQuery.data}
          compact={compact}
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        {presentation.kind === "authenticated-profile" ? (
          <DropdownMenuLabel className="space-y-0.5">
            <p className="truncate font-medium text-foreground">
              {presentation.displayName}
            </p>
            <p className="truncate">{presentation.email}</p>
          </DropdownMenuLabel>
        ) : (
          <DropdownMenuLabel>
            <p className="font-medium text-foreground">Signed in</p>
            <p>Your account details are temporarily unavailable.</p>
          </DropdownMenuLabel>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          destructive
          disabled={logout.isPending}
          onSelect={() => {
            handleAccountSignOut(() => {
              logout.mutate();
            });
          }}
        >
          <LogOut className="size-4" />
          {logout.isPending ? "Signing out..." : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
