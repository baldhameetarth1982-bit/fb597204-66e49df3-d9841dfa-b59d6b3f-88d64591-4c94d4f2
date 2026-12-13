import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Clock, CheckCircle2, XCircle, Building2, LogOut } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/config/roles";
import { getMyJoinRequestStatus, joinRequestQueryKey, type JoinRequestStatus } from "@/lib/onboarding.functions";
import { tu } from "@/lib/i18n";

export const Route = createFileRoute("/onboarding/pending")({
  head: () => ({ meta: [
    { title: "Society Request Status — SociyoHub" },
    { name: "description", content: "Check the status and details of your society join request." },
    { property: "og:title", content: "Society Request Status — SociyoHub" },
    { property: "og:description", content: "Check the status and details of your society join request." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: PendingApproval,
});

function PendingApproval() {
  const { isLoading, isAuthenticated, profile, primaryRole, signOut, refresh } = useAuth();
  const navigate = useNavigate();
  const [now, setNow] = useState(0);
  const [approvalError, setApprovalError] = useState(false);
  const [approvalRetry, setApprovalRetry] = useState(0);

  const request = useQuery({
    enabled: !!profile?.id && !profile?.society_id,
    queryKey: joinRequestQueryKey(profile?.id),
    refetchInterval: 10_000,
    queryFn: getMyJoinRequestStatus,
  });
  const req = request.data;

  useEffect(() => {
    if (req?.status !== "approved") return;
    let active = true;
    void refresh().then(() => {
      if (active) navigate({ to: primaryRole ? ROLE_HOME[primaryRole] : "/app/dashboard", replace: true });
    }).catch(() => { if (active) setApprovalError(true); });
    return () => { active = false; };
  }, [req?.status, navigate, primaryRole, refresh, approvalRetry]);

  useEffect(() => {
    if (!req) return;
    const snapshot = Date.parse(req.server_now);
    const receivedAt = Date.now();
    const update = () => setNow(snapshot + Date.now() - receivedAt);
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, [req?.server_now]);

  if (isLoading) return <div className="min-h-[60vh] grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (profile?.society_id && primaryRole) return <Navigate to={ROLE_HOME[primaryRole]} replace />;

  if (request.isLoading) return <div className="min-h-[60vh] grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  if (request.isError) {
    return (
      <div className="px-5 py-10 text-center">
        <p role="alert" className="text-sm text-muted-foreground">Your request status could not be loaded.</p>
        <Button variant="outline" className="mt-4 min-h-11" onClick={() => void request.refetch()}>Retry</Button>
      </div>
    );
  }

  if (!req) {
    return (
      <div className="px-5 py-10 text-center space-y-5">
        <p className="text-sm text-muted-foreground">{tu("op.you_don_t_have_a")}</p>
        <Button asChild className="h-12 rounded-2xl px-6"><Link to="/onboarding" search={{} as any}>{tu("op.get_started")}</Link></Button>
      </div>
    );
  }

  if (req.status === "cancelled") {
    return (
      <div className="px-5 py-10 text-center space-y-5">
        <p className="text-sm text-muted-foreground">This request is no longer active.</p>
        <Button asChild className="min-h-11"><Link to="/onboarding/join">Join a society</Link></Button>
      </div>
    );
  }

  const elapsed = Math.max(0, now - Date.parse(req.created_at));
  const elapsedLabel = formatElapsed(elapsed);

  if (req.status === "approved") {
    return (
      <div className="px-5 py-10 text-center space-y-5">
        <CheckCircle2 className="mx-auto h-12 w-12 text-primary" aria-hidden />
        <h1 className="text-2xl font-semibold">Your society joining request has been approved.</h1>
        <p className="text-sm text-muted-foreground">{req.society_name ?? "Society"} · {req.flat_label}</p>
        {approvalError && <p role="alert" className="text-sm text-destructive">Your access could not be refreshed.</p>}
        <Button disabled={!approvalError} className="min-h-11 w-full" onClick={() => { setApprovalError(false); setApprovalRetry((value) => value + 1); }}>
          {approvalError ? "Continue" : <Loader2 className="h-4 w-4 animate-spin" />}
        </Button>
      </div>
    );
  }

  if (req.status === "rejected") {
    return (
      <div className="px-5 py-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-destructive/10">
            <XCircle className="h-8 w-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">{tu("op.request_not_approved")}</h1>
          <p className="text-sm font-medium">{req.society_name ?? "Society"} · {req.flat_label}</p>
          {req.reason && <p className="text-sm text-muted-foreground">{tu("op.reason")} {req.reason}</p>}
        </div>
        <RequestDetails req={req} elapsedLabel={elapsedLabel} />
        <Button asChild className="w-full h-12 rounded-2xl"><Link to="/onboarding/join" search={{ retry: true }}>{tu("op.try_a_different_flat")}</Link></Button>
        <Button variant="ghost" onClick={signOut} className="w-full h-11 rounded-2xl">
          <LogOut className="h-4 w-4 mr-2" /> {tu("common.signOut")}
        </Button>
      </div>
    );
  }

  return (
    <div className="px-5 py-8 space-y-6">
      <div className="text-center space-y-3">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/10">
          <Clock className="h-8 w-8 text-primary" />
        </div>
        <Badge className="bg-amber-100 text-amber-900 border-0">{tu("op.pending_approval")}</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">{tu("op.almost_there")}</h1>
        <p className="text-sm text-muted-foreground">
          Your request is waiting for approval.
        </p>
      </div>

      <p className="text-center text-sm font-medium">{req.society_name ?? "Society"}</p>
      <RequestDetails req={req} elapsedLabel={elapsedLabel} />

      <Button variant="outline" onClick={() => void request.refetch()} className="w-full min-h-11 rounded-2xl">{tu("op.refresh_status")}</Button>
      <Button variant="ghost" onClick={signOut} className="w-full h-11 rounded-2xl">
        <LogOut className="h-4 w-4 mr-2" /> {tu("common.signOut")}
      </Button>
    </div>
  );
}

function RequestDetails({ req, elapsedLabel }: { req: JoinRequestStatus; elapsedLabel: string }) {
  return (
    <Card className="rounded-lg">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            {req.block_name && <p className="font-medium">{req.block_name}</p>}
            <p className="text-muted-foreground">{req.flat_number ?? req.flat_label}</p>
            <p className="mt-2 capitalize">{tu("op.requested_as")} {req.relationship}</p>
          </div>
          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        </div>
        <div className="border-t pt-3 text-xs text-muted-foreground">
          <p>{tu("nd.st.submitted")} {new Date(req.created_at).toLocaleString()}</p>
          <p className="mt-1">{elapsedLabel}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function formatElapsed(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  if (totalSeconds < 60) return "Submitted just now";
  const totalMinutes = Math.floor(totalSeconds / 60);
  if (totalMinutes < 60) return `Submitted ${totalMinutes} minute${totalMinutes === 1 ? "" : "s"} ago`;
  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) return `Submitted ${totalHours} hour${totalHours === 1 ? "" : "s"} ago`;
  const totalDays = Math.floor(totalHours / 24);
  return `Submitted ${totalDays} day${totalDays === 1 ? "" : "s"} ago`;
}
