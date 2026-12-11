import { AdminNav } from "@/components/admin/AdminNav";
import { NotificationBell } from "@/components/admin/NotificationBell";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { BrandSymbol, Wordmark } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { requireAdmin } from "@/lib/auth/session";
import { isDemo } from "@/lib/env";
import Link from "next/link";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-dvh bg-bg-elev lg:grid lg:grid-cols-[16rem_1fr] print:block print:bg-bg">
      <aside className="sticky top-0 z-30 border-b border-line bg-bg print:hidden lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-5 lg:h-20">
          <Link href="/admin" className="flex items-center gap-2.5">
            <BrandSymbol small className="h-9 w-auto" />
            <span className="flex flex-col gap-1.5 leading-none">
              <Wordmark className="h-[0.8rem] w-auto" />
              <span className="sr-only">Costanorama</span>
              <span className="block text-[0.6rem] font-semibold tracking-[0.24em] text-fg-subtle uppercase">Backoffice</span>
            </span>
          </Link>
          <NotificationBell />
        </div>
        <AdminNav />
        <div className="hidden shrink-0 border-t border-line p-4 lg:block">
          <p className="truncate text-sm font-semibold">{admin.name}</p>
          <p className="truncate text-xs text-fg-subtle">{admin.email}</p>
          <div className="mt-3 flex items-center gap-2">
            <ThemeToggle className="size-9" />
            <LogoutButton />
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 hidden h-20 print:hidden! items-center justify-between gap-4 border-b border-line bg-bg-elev/85 px-8 backdrop-blur lg:flex">
          <div className="flex items-center gap-3 text-sm text-fg-muted">
            {isDemo && <span className="rounded-full bg-warning/15 px-3 py-1 text-xs font-semibold text-warning">Modalità demo · dati di esempio</span>}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/" target="_blank" className="text-sm font-medium text-fg-muted hover:text-fg">
              Vedi sito ↗
            </Link>
          </div>
        </header>
        <main className="px-4 py-8 sm:px-8 lg:py-10 print:p-0">{children}</main>
      </div>
    </div>
  );
}
