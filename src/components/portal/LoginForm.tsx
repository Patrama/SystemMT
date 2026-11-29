import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { portalConfig } from "@/config/portal";
import { Button } from "@/components/ui/button";
import { FieldLabel, TextInput } from "@/components/ui/field";
import { SurfaceCard } from "@/components/ui/surface";
import { usePortalStore } from "@/lib/portal/store";

export function LoginForm() {
  const login = usePortalStore((state) => state.login);
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const id = userId.trim();
    const secret = pin.trim();
    if (!id || !secret) {
      setError(portalConfig.copy.blankCredentials);
      return;
    }
    setPending(true);
    setError("");
    try {
      const message = await login(id, secret);
      if (message) {
        setError(message);
        return;
      }
      await navigate({ to: "/tasks" });
    } catch {
      setError(portalConfig.copy.gatewayLink);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md pt-10 sm:pt-16">
      <SurfaceCard className="w-full">
        <div className="mb-5 flex flex-col items-center gap-3 text-center">
          <span className="grid size-11 place-items-center rounded-control bg-primary text-sm font-bold text-primary-fg">
            MT
          </span>
          <div>
            <h1 className="text-xl font-semibold leading-6">System authentication</h1>
            <p className="mt-2 text-sm leading-6 text-subtle">
              Use your assigned user ID and security PIN to continue.
            </p>
          </div>
        </div>
        <form className="flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)} noValidate>
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="login-uid">User ID</FieldLabel>
            <TextInput
              id="login-uid"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={userId}
              disabled={pending}
              onChange={(event) => setUserId(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="login-pin">Security PIN</FieldLabel>
            <TextInput
              id="login-pin"
              name="password"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={pin}
              disabled={pending}
              onChange={(event) => setPin(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
          <p
            className={error ? "text-center text-sm leading-6 text-warn" : "text-center text-sm leading-6 text-subtle"}
            role="status"
            aria-live="polite"
          >
            {error || (pending ? "Authenticating securely…" : "")}
          </p>
        </form>
      </SurfaceCard>
    </div>
  );
}
