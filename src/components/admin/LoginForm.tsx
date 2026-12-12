"use client";

import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { useRef, useState } from "react";
import { Field, Input, postJson } from "@/components/forms/fields";
import { TurnstileField } from "@/components/forms/TurnstileField";
import { Button } from "@/components/ui/Button";

export function LoginForm({ defaultEmail, next }: { defaultEmail: string; next: string }) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ts = useRef<TurnstileInstance | undefined>(undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return setError("Attendi la verifica anti-bot.");
    setBusy(true);
    setError(null);
    const { ok, data } = await postJson("/api/admin/login", { email, password, turnstileToken: token });
    if (ok) {
      // navigazione completa: la nuova pagina parte già con il cookie di sessione
      // e senza nulla in cache del client (next è validato lato server: solo /admin/…)
      window.location.replace(next);
      return;
    }
    setBusy(false);
    setError(data.error ?? "Accesso non riuscito");
    ts.current?.reset();
    setToken(null);
  };

  return (
    <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
      <Field label="Email" htmlFor="l-email">
        <Input id="l-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password" htmlFor="l-pass">
        <Input id="l-pass" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      <TurnstileField ref={ts} onToken={setToken} action="admin-login" />
      {error && (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
        Accedi
      </Button>
    </form>
  );
}
