import { createFileRoute } from "@tanstack/react-router";
import { GuestOnly } from "@/components/portal/gates";
import { LoginForm } from "@/components/portal/LoginForm";

export const Route = createFileRoute("/login")({
  component: LoginRoute,
});

function LoginRoute() {
  return (
    <GuestOnly>
      <LoginForm />
    </GuestOnly>
  );
}
