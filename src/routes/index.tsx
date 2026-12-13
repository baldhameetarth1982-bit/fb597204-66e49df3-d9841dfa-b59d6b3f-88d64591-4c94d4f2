import { createFileRoute, Navigate, useHydrated } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { structuredDataScript } from "@/lib/structured-data";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME, ROLES } from "@/config/roles";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { LegalFooter } from "@/components/shared/LegalFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SociyoHub — Society management, simplified" },
      {
        name: "description",
        content:
          "SociyoHub helps housing societies collect maintenance, share notices, and manage residents — all in one clean dashboard.",
      },
      { property: "og:title", content: "SociyoHub — Society management, simplified" },
      {
        property: "og:description",
        content:
          "SociyoHub helps housing societies collect maintenance, share notices, and manage residents — all in one clean dashboard.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://sociohub.live/" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "SociyoHub — Society management, simplified" },
      { name: "twitter:description", content: "SociyoHub helps housing societies collect maintenance, share notices, and manage residents." },
    ],
    links: [{ rel: "canonical", href: "https://sociohub.live/" }],
    scripts: [structuredDataScript({ path: "/", name: "SociyoHub — Society management, simplified" })],
  }),
  component: IndexRedirect,
});


function IndexRedirect() {
  const { isLoading, isAuthenticated, primaryRole, profile } = useAuth();

  // Owner rule: the very first screen for anyone signed out is sign in / sign up.
  // No marketing page in front of it (the product overview lives at /welcome).
  const hydrated = useHydrated();
  if (!hydrated || (!isLoading && !isAuthenticated)) {
    return (
      <div className="min-h-dvh flex flex-col bg-background">
        <div className="flex-1">
          <LoginScreen />
        </div>
        <LegalFooter compact />
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="min-h-[60vh] grid place-items-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (primaryRole === ROLES.SUPER_ADMIN) {
    return <Navigate to={ROLE_HOME[ROLES.SUPER_ADMIN]} replace />;
  }

  // Existing society admins/residents must never land on the create/join chooser.
  if (profile?.society_id && primaryRole) {
    return <Navigate to={ROLE_HOME[primaryRole]} replace />;
  }

  // Brand-new users without any society still land on onboarding.
  if (!profile?.society_id) {
    return <Navigate to="/onboarding" search={{} as any} replace />;
  }

  if (primaryRole) {
    return <Navigate to={ROLE_HOME[primaryRole]} replace />;
  }

  return <Navigate to="/onboarding" search={{} as any} replace />;
}
