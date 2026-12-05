import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Building2, Home, Car, Users, UserCheck, ShieldCheck, MessageSquare,
  Receipt, Wallet, BarChart3, TrendingDown, BookOpen,
  Settings2, UsersRound, Activity, LifeBuoy, Sparkles, KeyRound, Building,
  LayoutGrid, Compass, FileCheck2, Trophy, Palette, CalendarDays, Gavel,
  Wrench, Siren, Store,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { MobileHero } from "@/components/shared/MobileHero";
import { ShortcutGroups, type Shortcut } from "@/components/shared/ShortcutGroups";

export const Route = createFileRoute("/_society/society/more")({
  head: () => ({ meta: [{ title: "More — SociyoHub" }] }),
  component: MoreDirectory,
});

type Tile = Shortcut;

const DISCOVER: Tile[] = [
  { to: "/society/features", label: "mod.featureDirectory", icon: Compass },
];

const MANAGEMENT: Tile[] = [
  { to: "/society/residents", label: "nav.residents", icon: Users },
  { to: "/society/flats", label: "sd.s.houses", icon: Home },
  { to: "/society/blocks", label: "nav.blocks", icon: Building },
  { to: "/society/helpdesk", label: "sd.s.helpdesk", icon: LifeBuoy },
  { to: "/society/operations", label: "nav.operations", icon: Wrench },
  { to: "/society/approvals", label: "sd.s.approvals", icon: UserCheck },
  { to: "/society/verifications", label: "nav.verifications", icon: ShieldCheck },
  { to: "/society/visitors", label: "nav.visitors", icon: UsersRound, feature: "visitors" },
  { to: "/society/vehicles", label: "nav.vehicles", icon: Car, feature: "vehicles" },
  { to: "/society/parking", label: "notif.tab.parking", icon: Car, feature: "vehicles" },
  { to: "/society/amenities", label: "mod.amenities", icon: CalendarDays, feature: "amenities" },
  { to: "/society/maintenance", label: "mnt.title", icon: BookOpen },
  { to: "/society/communication", label: "mod.communication", icon: MessageSquare },
  { to: "/society/emergency", label: "mod.emergency", icon: Siren },
  { to: "/society/community", label: "mod.marketplace", icon: Store },
  { to: "/society/polls", label: "nav.polls", icon: Sparkles, feature: "polls" },
  { to: "/society/surveys", label: "mod.surveys", icon: Sparkles, feature: "polls" },
  { to: "/society/votes", label: "mod.formalVotes", icon: Gavel, feature: "polls" },
  { to: "/society/meetings", label: "mod.meetings", icon: CalendarDays },
  { to: "/society/agm", label: "mod.agm", icon: CalendarDays },
  { to: "/society/elections", label: "mod.elections", icon: Gavel },
  { to: "/society/data-export", label: "mod.dataExport", icon: FileCheck2 },
  { to: "/society/handover", label: "mod.handover", icon: FileCheck2 },
];

const FINANCE: Tile[] = [
  { to: "/society/billing", label: "nav.billing", icon: Receipt },
  { to: "/society/accounts", label: "mod.accounts", icon: Wallet, feature: "ledger" },
  { to: "/society/expenses", label: "accountsTabs.expenses", icon: TrendingDown, feature: "expenses" },
  { to: "/society/reports", label: "nav.reports", icon: BarChart3, feature: "advanced_reports" },
  { to: "/society/auditor-pack", label: "accountsTabs.auditorPack", icon: FileCheck2, feature: "advanced_reports" },
  { to: "/society/income", label: "mod.otherIncome", icon: Wallet, feature: "non_member_payments" },
  { to: "/society/qr", label: "mod.qr", icon: Wallet, feature: "smart_qr_collections" },
  { to: "/society/reconciliation", label: "inc.reconciliation", icon: Wallet, feature: "reconciliation" },
  { to: "/society/digest", label: "nav.aiDigest", icon: Sparkles, feature: "ai_digest" },
];

const COMMUNITY: Tile[] = [
  { to: "/society/leaderboard", label: "nav.leaderboard", icon: Trophy, feature: "leaderboard" },
];

const CERTIFICATES: Tile[] = [
  { to: "/society/no-dues", label: "mod.noDues", icon: FileCheck2, feature: "no_dues" },
];

const OTHER: Tile[] = [
  { to: "/society/business-profile", label: "setup.profile.label", icon: Building2 },
  { to: "/society/subscription", label: "st.sub", icon: Wallet },
  { to: "/society/team", label: "st.team", icon: Users, feature: "team_roles" },
  { to: "/society/privacy-settings", label: "st.tab.privacy", icon: ShieldCheck, feature: "privacy_controls" },
  { to: "/society/privacy-requests", label: "mod.privacyRequests", icon: ShieldCheck },
  { to: "/society/branding", label: "nav.branding", icon: Palette, feature: "custom_branding" },
  { to: "/society/import", label: "mod.residentImport", icon: Users, feature: "resident_import" },
  { to: "/society/bill-studio", label: "mod.billTemplates", icon: Receipt, feature: "bill_templates" },
  { to: "/society/automations", label: "nav.automations", icon: Activity, feature: "advanced_automation" },
  { to: "/society/knowledge", label: "mod.aiSecretary", icon: Sparkles, feature: "ai_secretary" },
  { to: "/society/custom-fields", label: "mod.customFields", icon: Settings2 },
  { to: "/society/setup", label: "mod.setupWizard", icon: Activity },
  { to: "/society/explorer", label: "mod.explorer", icon: KeyRound },
  { to: "/support", label: "settings.help", icon: LifeBuoy },
];

function MoreDirectory() {
  const { t } = useTranslation();
  return (
    <div className="pb-24">
      <MobileHero
        eyebrow={t("more.eyebrow")}
        title={t("nav.more")}
        subtitle={t("more.subtitle")}
        icon={LayoutGrid}
        variant="teal"
      />
      <div className="mx-auto max-w-xl px-4 pt-5">
        <ShortcutGroups
          upgradeTo="/society/subscription"
          groups={[
            { title: "more.discover", shortcuts: DISCOVER },
            { title: "more.management", shortcuts: MANAGEMENT },
            { title: "more.finance", shortcuts: FINANCE },
            { title: "nav.group.community", shortcuts: COMMUNITY },
            { title: "more.certificates", shortcuts: CERTIFICATES },
            { title: "vch.kind.other", shortcuts: OTHER },
          ]}
        />
      </div>
    </div>
  );
}
