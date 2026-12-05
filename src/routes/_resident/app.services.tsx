import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Shield,
  Car,
  AlertCircle,
  Sparkles,
  Wrench,
  PackageSearch,
  ChevronRight,
  Users,
  ScanLine,
  Siren,
  CalendarDays,
  Store,
} from "lucide-react";
import { ShortcutGroups, type ShortcutGroup } from "@/components/shared/ShortcutGroups";
import { ServiceDirectory } from "@/components/discovery/ServiceDirectory";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_resident/app/services")({
  head: () => ({
    meta: [
      { title: "Services — SociyoHub" },
      { name: "description", content: "Society shortcuts and trusted local services — electricians, plumbers, cleaning and more." },
    ],
  }),
  component: ServicesScreen,
});

function ServicesScreen() {
  const { roles } = useAuth();
  const { t } = useTranslation();
  const isGuard =
    roles.includes("security" as never) ||
    roles.includes("society_admin" as never) ||
    roles.includes("block_admin" as never);

  const groups: ShortcutGroup[] = [
    {
      title: "sv.gate",
      shortcuts: [
        { to: "/app/visitors", label: "sv.myVisitors", icon: Shield },
        { to: "/app/passes", label: "sv.passes", icon: CalendarDays },
        { to: "/app/vehicles", label: "nav.vehicles", icon: Car },
        { to: "/app/emergency", label: "re.title", icon: Siren },
      ],
    },
    {
      title: "nav.group.community",
      shortcuts: [
        { to: "/app/amenities", label: "mod.amenities", icon: CalendarDays },
        { to: "/app/events", label: "sv.events", icon: CalendarDays },
        { to: "/app/classes", label: "sv.classes", icon: CalendarDays },
        { to: "/app/groups", label: "sv.groups", icon: Users },
        { to: "/app/community", label: "cm.title", icon: Store },
      ],
    },
    {
      title: "nav.more",
      shortcuts: [
        { to: "/app/helpdesk", label: "home.qa.complaints", icon: AlertCircle },
        { to: "/app/helpdesk", label: "sv.dailyHelp", icon: Sparkles, search: { cat: "daily_help", new: true } },
        { to: "/app/helpdesk", label: "mnt.title", icon: Wrench, search: { cat: "maintenance", new: true } },
        { to: "/app/helpdesk", label: "sv.lostFound", icon: PackageSearch, search: { cat: "lost_found", new: true } },
      ],
    },
  ];

  return (
    <div className="px-5 py-6 space-y-6 pb-24">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("prof.services")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("sv.subtitle")}
        </p>
      </header>

      {isGuard && (
        <Link to="/app/guard" className="block active:scale-[0.99] transition-transform">
          <Card className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground border-0">
            <CardContent className="p-4 flex items-center gap-4 sm:p-4">
              <div className="h-12 w-12 rounded-2xl bg-white/20 grid place-items-center">
                <ScanLine className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <p className="font-semibold">{t("sv.guardDash")}</p>
                <p className="text-xs opacity-90">{t("sv.guardDesc")}</p>
              </div>
              <ChevronRight className="h-5 w-5" />
            </CardContent>
          </Card>
        </Link>
      )}

      <ShortcutGroups groups={groups} upgradeTo="/app/plan-required" />
      <ServiceDirectory />
    </div>
  );
}
