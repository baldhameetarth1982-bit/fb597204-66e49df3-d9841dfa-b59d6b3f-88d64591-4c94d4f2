import { createFileRoute } from "@tanstack/react-router";
import { sanitizeNextPath } from "@/lib/safe-next";
import { LoginScreen } from "@/components/auth/LoginScreen";

export const Route = createFileRoute("/_auth/login")({
  head: () => ({
    meta: [
      { title: "Sign in — SociyoHub" },
      { name: "description", content: "Sign in to SociyoHub — Google, Phone, Truecaller or email." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { next?: string } => {
    // Only accept same-origin relative paths as post-login return targets.
    const safe = sanitizeNextPath(s.next);
    return safe ? { next: safe } : {};
  },
  component: LoginPage,
});

function LoginPage() {
  const { next } = Route.useSearch();
  return <LoginScreen next={next} />;
}
