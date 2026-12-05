import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFeatureAccess } from "@/hooks/useFeatureAccess";
import { FEATURE_MIN_PLAN, PLAN_LABELS, type FeatureKey } from "@/lib/plan-features";
import { cn } from "@/lib/utils";

export type Shortcut = {
  to: string;
  /** i18n key for the label shown under the circle. */
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Plan feature that unlocks this shortcut; locked shortcuts open the plan page. */
  feature?: FeatureKey;
  /** Optional search params for the destination (ignored when locked). */
  search?: Record<string, unknown>;
  /** Marks the shortcut for the section currently shown below (in-page section pickers). */
  active?: boolean;
};

export type ShortcutGroup = {
  /** i18n key (or plain text) for the group subheading. */
  title: string;
  shortcuts: Shortcut[];
};

/**
 * Standard module landing layout: subheading per group, then circular icon
 * shortcuts three per row. Empty groups are skipped; no filler icons.
 * Locked shortcuts stay visible, say which plan includes them and open the
 * plan page. The server still enforces every plan check.
 */
export function ShortcutGroups({
  groups,
  upgradeTo,
}: {
  groups: ShortcutGroup[];
  upgradeTo: string;
}) {
  const { t } = useTranslation();
  const { hasFeature } = useFeatureAccess();
  return (
    <div className="space-y-6">
      {groups
        .filter((g) => g.shortcuts.length > 0)
        .map((g) => (
          <section key={g.title} aria-labelledby={`sg-${g.title}`}>
            <h2
              id={`sg-${g.title}`}
              className="mb-3 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              {t(g.title)}
            </h2>
            <ul className="grid grid-cols-3 gap-x-3 gap-y-5">
              {g.shortcuts.map((s) => {
                const locked = s.feature ? !hasFeature(s.feature) : false;
                const required = s.feature ? FEATURE_MIN_PLAN[s.feature] : null;
                const label = t(s.label);
                return (
                  <li key={s.to + s.label + JSON.stringify(s.search ?? {})} className="min-w-0">
                    <Link
                      to={(locked ? upgradeTo : s.to) as never}
                      search={(locked ? undefined : s.search) as never}
                      aria-label={locked && required ? `${label} — ${PLAN_LABELS[required]}` : label}
                      aria-current={s.active ? "page" : undefined}
                      className="group flex flex-col items-center gap-2 rounded-xl p-1 text-center outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      <span
                        className={cn(
                          "relative grid h-14 w-14 place-items-center rounded-full transition-transform duration-200 ease-out group-active:scale-95 motion-reduce:transition-none",
                          locked
                            ? "bg-muted text-muted-foreground"
                            : s.active
                              ? "bg-primary text-primary-foreground"
                              : "bg-primary/10 text-primary group-hover:bg-primary/15",
                        )}
                      >
                        <s.icon className="h-6 w-6" />
                        {locked && (
                          <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full border border-background bg-card text-muted-foreground">
                            <Lock className="h-3 w-3" aria-hidden />
                          </span>
                        )}
                      </span>
                      <span className="w-full break-words text-xs font-medium leading-tight hyphens-auto">
                        {label}
                      </span>
                      {locked && required && (
                        <span className="-mt-1 text-[10px] leading-none text-muted-foreground">
                          {PLAN_LABELS[required]}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </div>
  );
}
