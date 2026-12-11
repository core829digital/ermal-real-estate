"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { postJson } from "@/components/forms/fields";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await postJson("/api/admin/logout", {});
        router.replace("/admin/login");
        router.refresh();
      }}
      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-full border border-line text-sm font-medium transition-colors hover:bg-fg/5"
    >
      <LogOut className="size-4" /> Esci
    </button>
  );
}
