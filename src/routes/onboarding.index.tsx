import { PendingRoleInvites } from "@/components/roles/PendingRoleInvites";
import { Link, Navigate, createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/config/roles";
import { supabase } from "@/integrations/supabase/client";
import { getMyJoinRequestStatus, joinRequestQueryKey } from "@/lib/onboarding.functions";
import { tu } from "@/lib/i18n";

export const Route = createFileRoute("/onboarding/")({
  head: () => ({ meta: [
    { title: "Get Started — SociyoHub" },
    { name: "description", content: "Choose how to set up or join your SociyoHub society account." },
    { property: "og:title", content: "Get Started — SociyoHub" },
    { property: "og:description", content: "Choose how to set up or join your SociyoHub society account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  validateSearch: (s: Record<string, unknown>) => typeof s.ref === "string" ? { ref: s.ref } : {},
  component: OnboardingChoice,
});

function OnboardingChoice() {
  const { isLoading, profile, primaryRole } = useAuth();
  const { ref } = useSearch({ from: "/onboarding/" });

  useEffect(() => { if (ref) localStorage.setItem("sociohub:ref", ref); }, [ref]);

  const joinRequest = useQuery({
    queryKey: joinRequestQueryKey(profile?.id),
    enabled: !!profile?.id && !profile?.society_id,
    staleTime: 10_000,
    queryFn: getMyJoinRequestStatus,
  });
  const guardRequest = useQuery({
    queryKey: ["my-guard-join-request", profile?.id],
    enabled: !!profile?.id && !profile?.society_id,
    staleTime: 10_000,
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data, error } = await supabase
        .from("guard_join_requests")
        .select("id,status")
        .eq("user_id", profile.id)
        .eq("status", "pending")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const needsRequestCheck = !!profile?.id && !profile.society_id;
  if (isLoading || (needsRequestCheck && (joinRequest.isLoading || guardRequest.isLoading))) {
    return (
      <div className="min-h-[60vh] grid place-items-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (profile?.society_id && primaryRole) {
    return <Navigate to={ROLE_HOME[primaryRole]} replace />;
  }
  if (joinRequest.data && ["pending", "rejected", "approved"].includes(joinRequest.data.status)) {
    return <Navigate to="/onboarding/pending" replace />;
  }
  if (guardRequest.data) return <Navigate to="/onboarding/guard" replace />;
  if (joinRequest.isError || guardRequest.isError) {
    return (
      <div className="px-5 py-10 text-center">
        <p role="alert" className="text-sm text-muted-foreground">Your request status could not be checked.</p>
        <Button className="mt-4 min-h-11" variant="outline" onClick={() => { void joinRequest.refetch(); void guardRequest.refetch(); }}>Retry</Button>
      </div>
    );
  }
  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="px-5 py-8 space-y-6">
      <header className="space-y-1">
        <p className="text-sm text-muted-foreground">{tu("op.welcome")} {firstName} 👋</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tu("op.how_would_you_like_to")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {tu("op.choose_one_to_continue_you")}
        </p>
      </header>
      <PendingRoleInvites />

      <div className="space-y-4">
        <Link to="/onboarding/create" className="block group">
          <Card className="rounded-3xl border-0 shadow-md bg-gradient-to-br from-primary to-primary/85 text-primary-foreground transition-transform group-active:scale-[0.98]">
            <CardContent className="p-6 flex items-start gap-4 sm:p-6">
              <div className="h-14 w-14 rounded-2xl bg-primary-foreground/15 grid place-items-center text-3xl">
                🏢
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  {tu("op.create_society")}
                </h2>
                <p className="mt-1 text-sm opacity-90">
                  {tu("op.set_up_your_building_add")}
                </p>
                <p className="mt-2 text-xs font-medium opacity-95">{tu("ln.ob.trialBadge")}</p>
                <span className="mt-3 inline-flex items-center text-sm font-medium opacity-95">
                  {tu("op.get_started")} <ArrowRight className="h-4 w-4 ml-1" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link to="/onboarding/join" className="block group">
          <Card className="rounded-3xl border border-border shadow-sm bg-background transition-transform group-active:scale-[0.98]">
            <CardContent className="p-6 flex items-start gap-4 sm:p-6">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 grid place-items-center text-3xl">
                🏘️
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold text-foreground">
                  {tu("op.join_society")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {tu("op.enter_an_invite_code_from")}
                </p>
                <span className="mt-3 inline-flex items-center text-sm font-medium text-primary">
                  {tu("otp.enter")} <ArrowRight className="h-4 w-4 ml-1" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

      </div>

      <p className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
        {tu("ln.gj.cardTitle")} · <Link to="/onboarding/guard" className="font-medium text-primary underline-offset-2 hover:underline">{tu("otp.enter")}</Link>
      </p>
    </div>
  );
}
