import { Link, useRouterState } from "@tanstack/react-router";
import { ShoppingBag, UserRound } from "lucide-react";
import { tu } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ITEMS = [
  { to: "/onboarding/marketplace", label: "nav.marketplace", icon: ShoppingBag, match: ["/onboarding/marketplace", "/onboarding/cart"] },
  { to: "/settings", label: "common.account", icon: UserRound, match: ["/settings"] },
] as const;

export function OnboardingBottomNav() {
  const path = useRouterState({ select: (state) => state.location.pathname });

  return (
    <nav
      aria-label={tu("common.accountMenu")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <ul className="mx-auto grid max-w-[480px] grid-cols-2 px-2">
        {ITEMS.map((item) => {
          const active = item.match.some((route) => path === route || path.startsWith(`${route}/`));
          const Icon = item.icon;
          const label = tu(item.label);
          return (
            <li key={item.to} className="min-w-0">
              <Link
                to={item.to}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[60px] flex-col items-center justify-center gap-1 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}