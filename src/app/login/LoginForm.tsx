"use client";

import { useState, FormEvent, Suspense } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Input, PasswordInput, FieldGroup } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

const WELCOME_REDIRECT_DELAY_MS = 1500;

function WelcomeOverlay({ name }: { name: string }) {
  return (
    <div className="animate-welcome-overlay fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background">
      <Image
        src="/skybell-logo.png"
        alt="Skybell"
        width={1997}
        height={884}
        preload
        className="animate-welcome-logo h-14 w-auto"
      />
      <p className="animate-welcome-text text-lg font-semibold text-foreground">
        Welcome back, {name}!
      </p>
    </div>
  );
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [welcomeName, setWelcomeName] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      setLoading(false);
      setError("Incorrect email or password.");
      return;
    }

    const session = await getSession();
    setWelcomeName(session?.user?.name || session?.user?.email || "");

    setTimeout(() => {
      router.push(callbackUrl);
      router.refresh();
    }, WELCOME_REDIRECT_DELAY_MS);
  }

  if (welcomeName !== null) {
    return <WelcomeOverlay name={welcomeName} />;
  }

  return (
    <form onSubmit={onSubmit}>
      <FieldGroup label="Email" htmlFor="email">
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FieldGroup>
      <FieldGroup label="Password" htmlFor="password">
        <PasswordInput
          id="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </FieldGroup>

      {error && <p className="mb-4 text-sm text-danger">{error}</p>}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}

export function LoginForm() {
  return (
    <Suspense>
      <LoginFormInner />
    </Suspense>
  );
}
