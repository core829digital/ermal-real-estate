"use client";

import { useState, useTransition } from "react";
import { saveInternalNotes } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const MAX = 2000;

export function InternalNotes({ id, initial }: { id: string; initial: string | null }) {
  const [value, setValue] = useState(initial ?? "");
  const [saved, setSaved] = useState(initial ?? "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const dirty = value.trim() !== saved.trim();

  const save = () =>
    start(async () => {
      const r = await saveInternalNotes(id, value);
      if (r.ok) {
        setSaved(value);
        setMsg({ ok: true, t: r.message ?? "Salvato" });
      } else setMsg({ ok: false, t: r.error });
    });

  return (
    <div>
      <label htmlFor={`notes-${id}`} className="sr-only">
        Note interne
      </label>
      <textarea
        id={`notes-${id}`}
        value={value}
        maxLength={MAX}
        rows={5}
        onChange={(e) => {
          setValue(e.target.value);
          setMsg(null);
        }}
        placeholder="Orario di arrivo, richieste particolari, allergie, chi ha consegnato le chiavi…"
        className="w-full resize-y rounded-2xl border border-line bg-bg-elev p-4 text-sm leading-relaxed outline-none focus:border-brand"
      />
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs text-fg-subtle">
          Visibili solo allo staff · {value.length}/{MAX}
        </p>
        <div className="flex items-center gap-3">
          {msg && <span className={cn("text-xs font-medium", msg.ok ? "text-success" : "text-danger")}>{msg.t}</span>}
          <button type="button" onClick={save} disabled={!dirty || pending} className="h-9 rounded-full bg-fg px-4 text-sm font-semibold text-bg disabled:opacity-40">
            {pending ? "Salvo…" : "Salva note"}
          </button>
        </div>
      </div>
    </div>
  );
}
