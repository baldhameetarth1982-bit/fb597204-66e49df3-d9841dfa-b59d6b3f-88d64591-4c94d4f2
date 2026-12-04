import { useTranslation } from "react-i18next";
import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Home, Users, Plus, Megaphone, User, LayoutDashboard, Receipt, Wrench, MoreHorizontal, ArrowDownCircle, ArrowUpCircle, Wallet } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { tu } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const OLD_TABS = [
  { to: "/society/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, match: ["/society/dashboard"] },
  {
    to: "/society/billing",
    labelKey: "nav.billing",
    icon: Receipt,
    match: [
      "/society/billing",
      "/society/billing-settings",
      "/society/bill-studio",
      "/society/bills",
      "/society/accounts",
      "/society/ledger",
      "/society/expenses",
      "/society/income",
      "/society/vouchers",
      "/society/qr",
      "/society/budgets",
      "/society/books",
      "/society/auditor-pack",
      "/society/payments",
      "/society/defaulters",
      "/society/receipts",
      "/society/event-money",
      "/society/payouts",
      "/society/reports",
    ],
  },
  {
    to: "/society/residents",
    labelKey: "nav.residents",
    icon: Users,
    match: [
      "/society/residents",
      "/society/flats",
      "/society/blocks",
      "/society/approvals",
      "/society/verifications",
      "/society/import",
    ],
  },
  {
    to: "/society/matrix",
    labelKey: "nav.operations",
    icon: Wrench,
    match: [
      "/society/matrix",
      // "/society/matrix-import" retired in Stage 2E — canonical route is /society/import.
      "/society/maintenance",
      "/society/visitors",
      "/society/vehicles",
      "/society/polls",
      "/society/announcements",
      "/society/digest",
      "/society/contacts",
      "/society/bylaws",
      "/society/automations",
    ],
  },
  {
    to: "/society/more",
    labelKey: "nav.more",
    icon: MoreHorizontal,
    match: [
      "/society/more",
      "/society/business-profile",
      "/society/team",
      "/society/custom-fields",
      "/society/explorer",
      "/society/setup",
      "/society/leaderboard",
    ],
  },
] as const;


const match = (key: string) => OLD_TABS.find((t) => t.labelKey === key)!.match as readonly string[];

/** Five-button layout: Home · Records · Quick entry (centre) · Notices · Profile. */
const LEFT = [
  { to: "/society/dashboard", labelKey: "nav.home", icon: Home, match: [...match("nav.dashboard"), ...match("nav.billing"), ...match("nav.operations").filter((p) => p !== "/society/announcements")] },
  { to: "/society/residents", labelKey: "nav.residents", icon: Users, match: match("nav.residents") },
] as const;
const RIGHT = [
  { to: "/society/announcements", labelKey: "nav.announcements", icon: Megaphone, match: ["/society/announcements"] },
  { to: "/society/more", labelKey: "nav.profile", icon: User, match: match("nav.more") },
] as const;

const QUICK = [
  { to: "/society/expenses", labelKey: "acc.expense", icon: ArrowUpCircle, tone: "bg-rose-50 text-rose-600" },
  { to: "/society/income/new", labelKey: "nav.income", icon: ArrowDownCircle, tone: "bg-emerald-50 text-emerald-600" },
  { to: "/society/payments", labelKey: "op.record_payment", icon: Wallet, tone: "bg-sky-50 text-sky-600" },
] as const;

type Tab = { to: string; labelKey: string; icon: typeof Home; match: readonly string[] };

function NavItem({ it, path }: { it: Tab; path: string }) {
  const { t } = useTranslation();
  const active = it.match.some((p) => path === p || path.startsWith(p + "/"));
  const Icon = it.icon;
  return (
    <li className="min-w-0">
      <Link
        to={it.to}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-w-0 flex-col items-center justify-center gap-1 py-2 min-h-[60px] text-[11px] font-medium transition-colors",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span className={cn("grid h-8 w-12 place-items-center rounded-md transition-colors", active && "bg-primary/10")}>
          <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} />
        </span>
        <span className="block w-full max-w-full truncate px-0.5 text-center leading-tight">{t(it.labelKey)}</span>
      </Link>
    </li>
  );
}

export function SocietyAdminBottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav
        aria-label={t("nav.adminNav")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <ul className="mx-auto grid grid-cols-5 max-w-[480px] px-1">
          {LEFT.map((it) => <NavItem key={it.to} it={it} path={path} />)}
          <li className="min-w-0 grid place-items-center">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={tu("op.add_entry")}
              aria-haspopup="dialog"
              className="-mt-6 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Plus className="h-7 w-7" />
            </button>
          </li>
          {RIGHT.map((it) => <NavItem key={it.to} it={it} path={path} />)}
        </ul>
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
          <SheetHeader>
            <SheetTitle>{tu("op.add_entry")}</SheetTitle>
          </SheetHeader>
          <ul className="mt-4 grid grid-cols-3 gap-3">
            {QUICK.map((q) => {
              const Icon = q.icon;
              return (
                <li key={q.to} className="min-w-0">
                  <Link
                    to={q.to}
                    onClick={() => setOpen(false)}
                    className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background p-3 text-center text-xs font-medium transition-transform active:scale-[0.98]"
                  >
                    <span className={cn("grid h-10 w-10 place-items-center rounded-full", q.tone)}><Icon className="h-5 w-5" /></span>
                    <span className="block w-full truncate">{tu(q.labelKey)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}
