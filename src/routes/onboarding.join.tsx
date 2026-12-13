import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { userMessage } from "@/lib/user-error";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Loader2, CheckCircle2, DoorOpen, User, Key, KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { OnboardingStepper } from "@/components/system/OnboardingStepper";
import { getJoinStructure, getMyJoinRequestStatus, joinRequestQueryKey, submitJoinRequestForUnit, type JoinStructure } from "@/lib/onboarding.functions";
import { supabase } from "@/integrations/supabase/client";
import { tu } from "@/lib/i18n";
import { guardShiftError } from "@/lib/guard-shift";

export const Route = createFileRoute("/onboarding/join")({
  head: () => ({ meta: [
    { title: "Join a Society — SociyoHub" },
    { name: "description", content: "Join a society using its code and select your building and home." },
    { property: "og:title", content: "Join a Society — SociyoHub" },
    { property: "og:description", content: "Join a society using its code and select your building and home." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  validateSearch: (search: Record<string, unknown>) => search.retry === true || search.retry === "1" ? { retry: true } : {},
  component: JoinFlow,
});

type Society = { id: string; name: string; city: string | null; state: string | null };
type Step = "code" | "details" | "submit";

function JoinFlow() {
  const { isLoading, isAuthenticated, profile } = useAuth();
  const { retry } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<Step>("code");
  const [society, setSociety] = useState<Society | null>(null);

  const [code, setCode] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);

  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"owner" | "tenant" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [structure, setStructure] = useState<JoinStructure | null>(null);
  const [structureBusy, setStructureBusy] = useState(false);
  const [structureError, setStructureError] = useState<string | null>(null);
  const [blockId, setBlockId] = useState<string | null>(null);
  const [unitId, setUnitId] = useState<string | null>(null);
  const units = structure?.units ?? [];
  const blocks = structure?.blocks ?? [];
  const hasUnits = units.length > 0;
  const usesBlocks = hasUnits && blocks.length > 0;
  const visibleUnits = units.filter((unit) => (usesBlocks ? unit.block_id === blockId : true));
  const selectedUnit = units.find((unit) => unit.id === unitId) ?? null;
  const selectedBlock = blocks.find((block) => block.id === blockId) ?? null;
  const unitLabel = selectedUnit ? (selectedBlock ? `${selectedBlock.name} - ${selectedUnit.label}` : selectedUnit.label) : "";
  const unitReady = !!selectedUnit;

  const verifiedPhoneQuery = useQuery({
    queryKey: ["verified-phone", profile?.id],
    enabled: !!profile?.id,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data, error } = await supabase.from("phone_verifications").select("phone").eq("user_id", profile.id).maybeSingle();
      if (error) throw new Error("Could not load your verified phone number.");
      return data?.phone ?? null;
    },
  });
  const verifiedPhone = verifiedPhoneQuery.data ?? "";

  const existingRequest = useQuery({
    queryKey: joinRequestQueryKey(profile?.id),
    enabled: isAuthenticated && !!profile?.id && !profile?.society_id,
    queryFn: getMyJoinRequestStatus,
  });

  useEffect(() => {
    if (profile?.full_name && !fullName) setFullName(profile.full_name);
  }, [profile?.full_name, fullName]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] grid place-items-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (profile?.society_id) return <Navigate to="/app/dashboard" replace />;
  if (existingRequest.isLoading) {
    return <div className="min-h-[60vh] grid place-items-center text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }
  if (existingRequest.isError) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-5 py-10 text-center">
        <p role="alert" className="text-sm text-muted-foreground">Your existing request could not be checked.</p>
        <Button className="min-h-11 w-full" variant="outline" onClick={() => void existingRequest.refetch()}>Retry</Button>
      </div>
    );
  }
  if (existingRequest.data && ["pending", "approved"].includes(existingRequest.data.status)) {
    return <Navigate to="/onboarding/pending" replace />;
  }
  if (existingRequest.data?.status === "rejected" && !retry) {
    return <Navigate to="/onboarding/pending" replace />;
  }

  const stepIndex = { code: 1, details: 2, submit: 3 }[step];

  async function verifyCode() {
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length < 4) {
      toast.error(tu("op.enter_the_society_code"));
      return;
    }
    setCodeBusy(true);
    try {
      const { data, error } = await supabase.rpc("find_society_by_code", { _code: trimmed });
      if (error) throw new Error(error.message);
      const match = data?.[0];
      if (!match) {
        toast.error(tu("op.that_code_doesn_t_match"));
        return;
      }
      setSociety({ id: match.id, name: match.name, city: match.city, state: match.state });
      setStructure(null);
      setRole(null);
      setBlockId(null);
      setUnitId(null);
      setStep("details");
    } catch (e: any) {
      toast.error(userMessage(e, "Could not verify code"));
    } finally {
      setCodeBusy(false);
    }
  }

  async function selectRelationship(nextRole: "owner" | "tenant") {
    if (!society || structureBusy) return;
    setRole(nextRole);
    setStructure(null);
    setStructureError(null);
    setBlockId(null);
    setUnitId(null);
    setStructureBusy(true);
    try {
      setStructure(await getJoinStructure(society.id, code.trim(), nextRole));
    } catch (error) {
      setStructureError(userMessage(error, "Could not load available homes."));
    } finally {
      setStructureBusy(false);
    }
  }

  async function submit() {
    if (!society || !role || submitting) return;
    if (!fullName.trim() || !unitReady) {
      toast.error(tu("op.please_fill_in_all_fields"));
      return;
    }
    setSubmitting(true);
    try {
      if (!selectedUnit) throw new Error("Please choose your house");
      await submitJoinRequestForUnit({
        societyId: society.id,
        code: code.trim(),
        fullName: fullName.trim(),
        blockId: selectedUnit.block_id,
        flatId: selectedUnit.id,
        mobile: verifiedPhone || null,
        ownerOrTenant: role,
      });
      await queryClient.invalidateQueries({ queryKey: joinRequestQueryKey(profile?.id) });
      toast.success(tu("nd.submitted"));
      navigate({ to: "/onboarding/pending" });
    } catch (e: any) {
      toast.error(guardShiftError(e) ?? userMessage(e, "Could not submit"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="px-5 py-5 space-y-5 max-w-md mx-auto">
      <Button
        variant="ghost"
        className="min-h-11 px-2 text-muted-foreground"
        onClick={() => {
          if (step === "code") navigate({ to: "/onboarding", search: {} });
          else if (step === "details") setStep("code");
          else setStep("details");
        }}
      ><ArrowLeft className="mr-1 h-4 w-4" />{tu("common.back")}</Button>

      <OnboardingStepper
        step={stepIndex}
        total={3}
        labels={["Enter code", "Select home", "Confirm"]}
      />

      {step === "code" && (
        <section className="space-y-4">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight">{tu("op.enter_society_code")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the Society Code shared by your Society Admin.
            </p>
          </header>
          <Card className="rounded-2xl">
            <CardContent className="p-5 space-y-3 sm:p-5">
              <Label htmlFor="code" className="flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-primary" /> {tu("op.society_code")}
              </Label>
              <Input
                id="code"
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 12))}
                placeholder="e.g. AB12CD"
                className="h-14 rounded-2xl text-center tracking-[0.4em] font-mono text-xl"
              />
            </CardContent>
          </Card>
          <Button onClick={verifyCode} disabled={codeBusy || code.length < 4} className="w-full min-h-12 rounded-2xl">
            {codeBusy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            SEARCH
          </Button>
        </section>
      )}

      {step === "details" && society && (
        <section className="space-y-4">
          <header>
            <p className="text-xs text-muted-foreground">{society.name}</p>
            <h1 className="text-2xl font-semibold tracking-tight">{tu("op.your_details")}</h1>
          </header>
          <Card className="rounded-2xl">
            <CardContent className="p-5 space-y-4 sm:p-5">
              <div className="space-y-2">
                <Label htmlFor="fullName">{tu("auth.fullName")}</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 rounded-2xl"
                  placeholder={tu("op.priya_sharma")}
                />
              </div>
              <div className="space-y-2">
                <Label>{tu("op.owner_or_tenant")}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { v: "owner", label: "Owner", Icon: Key },
                      { v: "tenant", label: "Tenant", Icon: User },
                    ] as const
                  ).map(({ v, label, Icon }) => (
                    <Button
                      key={v}
                      type="button"
                      variant={role === v ? "secondary" : "outline"}
                      disabled={structureBusy}
                      onClick={() => void selectRelationship(v)}
                      className="min-h-11 justify-start"
                    >
                      <Icon className="mr-2 h-4 w-4" /> {label}
                      {role === v && <CheckCircle2 className="ml-auto h-4 w-4 text-primary" />}
                    </Button>
                  ))}
                </div>
              </div>
              {structureBusy && <p role="status" className="text-sm text-muted-foreground"><Loader2 className="mr-1 inline h-4 w-4 animate-spin" />Loading available homes…</p>}
              {structureError && <p role="alert" className="text-sm text-destructive">{structureError}</p>}
              {!role && <p className="text-sm text-muted-foreground">Choose owner or tenant to see available homes.</p>}
              {role && structure && !structureBusy && hasUnits && (
                <>
                  {usesBlocks && (
                    <div className="space-y-2">
                      <Label>{tu("op.select_block")}</Label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={tu("mnt.block")}>
                        {blocks.map((block) => (
                          <Button
                            key={block.id}
                            type="button"
                            role="radio"
                            aria-checked={blockId === block.id}
                            variant={blockId === block.id ? "secondary" : "outline"}
                            onClick={() => { setBlockId(block.id); setUnitId(null); }}
                            className="min-h-11 min-w-0 justify-center truncate px-3"
                          >{block.name}</Button>
                        ))}
                      </div>
                    </div>
                  )}
                  {(!usesBlocks || blockId) && (
                    <div className="space-y-2">
                      <Label>{tu("op.select_house")}</Label>
                      <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4" role="radiogroup" aria-label={tu("gd.houseLabel")}>
                        {visibleUnits.map((unit) => (
                          <Button
                            key={unit.id}
                            type="button"
                            role="radio"
                            aria-checked={unitId === unit.id}
                            variant={unitId === unit.id ? "secondary" : "outline"}
                            onClick={() => setUnitId(unit.id)}
                            className="min-h-11 min-w-0 truncate px-2 text-sm"
                          >{unit.label}</Button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
              {role && structure && !structureBusy && !hasUnits && (
                <div role="status" className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                  No available homes for this relationship. Ask your Society Admin for help.
                </div>
              )}
              <div className="rounded-2xl bg-secondary/50 p-3 text-sm">
                {verifiedPhoneQuery.isError && <p role="alert" className="mb-2 text-xs text-destructive">Your verified phone could not be loaded.</p>}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{tu("op.verified_mobile")}</span>
                  <span className="font-medium">{verifiedPhone || "—"}</span>
                </div>
              </div>
            </CardContent>
          </Card>
          <Button
            onClick={() => setStep("submit")}
            disabled={!fullName.trim() || !unitReady || !role}
            className="w-full h-12 rounded-2xl"
          >
            {tu("op.continue")}
          </Button>
        </section>
      )}

      {step === "submit" && society && role && (
        <section className="space-y-4">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight">{tu("op.confirm_submit")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{tu("op.your_admin_will_review_this")}</p>
          </header>
          <Card className="rounded-2xl">
            <CardContent className="p-5 space-y-3 sm:p-5">
              <Row label={tu("nav.society")} value={society.name} />
              <Row label={tu("gd.houseLabel")} value={unitLabel} />
              <Row label={tu("common.name")} value={fullName} />
              <Row label={tu("op.role")} value={role[0].toUpperCase() + role.slice(1)} />
              <Row label={tu("op.mobile")} value={verifiedPhone || "—"} />
            </CardContent>
          </Card>
          <Button disabled={submitting} onClick={submit} className="w-full h-12 rounded-2xl">
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            <DoorOpen className="h-4 w-4 mr-2" /> {tu("hd.submit")}
          </Button>
        </section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold truncate">{value}</span>
    </div>
  );
}
