import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, PageShell } from "@/components/shared/PageHeader";
import { Users, Truck, CalendarClock, Package, Boxes, ShoppingCart, BarChart3 } from "lucide-react";
import { ShortcutGroups, type ShortcutGroup } from "@/components/shared/ShortcutGroups";
import { PurchasesTab } from "@/features/procurement/procurement";
import { MaintenanceScheduleTab } from "@/components/operations/MaintenanceScheduleTab";
import { HelpdeskReportsTab } from "@/components/operations/HelpdeskReportsTab";
import {
  StaffTab,
  VendorsTab,
  AssetsTab,
  InventoryTab,
} from "@/components/operations/OperationsTabs";
import { tu } from "@/lib/i18n";

export const Route = createFileRoute("/_society/society/operations")({
  head: () => ({
    meta: [
      { title: "Operations — SociyoHub" },
      {
        name: "description",
        content:
          "Society staff, vendors and contracts, assets with service history, inventory, purchase requests, vendor ratings and helpdesk reports.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } =>
    TAB_KEYS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {},
  component: OperationsPage,
});

const TAB_KEYS = [
  "staff",
  "vendors",
  "maintenance",
  "assets",
  "inventory",
  "purchases",
  "reports",
] as const;
type Tab = (typeof TAB_KEYS)[number];

// Circular section picker: each circle opens that section below (kept in the URL). Titles/labels are i18n keys.
const SECTIONS: {
  title: string;
  items: [Tab, string, ShortcutGroup["shortcuts"][number]["icon"]][];
}[] = [
  {
    title: "op.sec_people",
    items: [
      ["staff", "op.sec_staff", Users],
      ["vendors", "exp.vendors", Truck],
    ],
  },
  {
    title: "op.sec_upkeep",
    items: [
      ["maintenance", "op.sec_maintenance", CalendarClock],
      ["assets", "op.assets", Package],
      ["inventory", "op.inventory", Boxes],
    ],
  },
  {
    title: "op.sec_purchases_reports",
    items: [
      ["purchases", "op.sec_purchases", ShoppingCart],
      ["reports", "nav.reports", BarChart3],
    ],
  },
];

function OperationsPage() {
  const tab = Route.useSearch().tab ?? "staff";
  const groups: ShortcutGroup[] = SECTIONS.map((g) => ({
    title: g.title,
    shortcuts: g.items.map(([key, label, icon]) => ({
      to: "/society/operations",
      label,
      icon,
      search: { tab: key },
      active: tab === key,
    })),
  }));
  return (
    <PageShell>
      <PageHeader
        title={tu("nav.operations")}
        description={tu("op.staff_vendors_assets_and_stock")}
      />
      <nav aria-label={tu("op.operations_sections")} className="mb-6">
        <ShortcutGroups groups={groups} upgradeTo="/society/subscription" />
      </nav>
      {tab === "staff" && <StaffTab />}
      {tab === "vendors" && <VendorsTab />}
      {tab === "maintenance" && <MaintenanceScheduleTab />}
      {tab === "assets" && <AssetsTab />}
      {tab === "inventory" && <InventoryTab />}
      {tab === "purchases" && <PurchasesTab />}
      {tab === "reports" && <HelpdeskReportsTab />}
    </PageShell>
  );
}
