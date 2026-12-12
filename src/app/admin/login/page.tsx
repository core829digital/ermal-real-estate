import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandSymbol, Wordmark } from "@/components/brand/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdmin, safeAdminPath } from "@/lib/auth/session";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Accesso backoffice", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const next = safeAdminPath((await searchParams).da);
  if (await getAdmin()) redirect(next);
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-cipresso lg:block">
        <svg className="absolute inset-0 size-full" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <rect width="800" height="1000" fill="#1E3E4F" />
          <circle cx="560" cy="300" r="70" fill="#BBE8ED" opacity="0.9" />
          <path d="M0 620C200 540 420 560 800 600V1000H0Z" fill="#2F5A70" />
          <path d="M0 720C240 660 480 720 800 700V1000H0Z" fill="#3B6A82" />
          <path d="M0 840C260 790 540 850 800 820V1000H0Z" fill="#6093AC" />
        </svg>
        <div className="relative flex h-full flex-col justify-between p-14 text-[#EAF1F4]">
          <p className="flex items-center gap-3.5">
            <BrandSymbol variant="night" className="h-12 w-auto" />
            <Wordmark className="h-[1.15rem] w-auto" />
            <span className="sr-only">Costanorama</span>
          </p>
          <div>
            <p className="eyebrow !text-azzurro">Backoffice</p>
            <p className="display mt-4 max-w-md text-5xl">Prenotazioni, residenze e notifiche in un solo posto.</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center bg-bg px-6 py-16">
        <div className="w-full max-w-sm">
          <BrandSymbol className="h-14 w-auto" />
          <h1 className="display mt-8 text-5xl">Accedi</h1>
          <p className="mt-2 text-sm text-fg-muted">Area riservata allo staff di Costanorama.</p>
          {env.admin.isDemo && (
            <div className="mt-6 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
              <p className="font-semibold">Credenziali demo</p>
              <p className="mt-1 font-mono text-xs leading-relaxed">
                {env.admin.email}
                <br />
                {env.admin.password}
              </p>
              <p className="mt-2 text-xs text-fg-muted">Visibili solo finché ADMIN_PASSWORD non è impostata.</p>
            </div>
          )}
          <LoginForm defaultEmail={env.admin.isDemo ? env.admin.email : ""} next={next} />
        </div>
      </div>
    </main>
  );
}
