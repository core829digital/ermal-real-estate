import { forwardRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inputClass =
  "w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-[0.95rem] text-fg placeholder:text-fg-subtle/80 outline-none transition-[border-color,box-shadow] duration-300 hover:border-line-strong focus:border-brand focus:shadow-[0_0_0_4px_rgb(96_147_172/0.18)] aria-[invalid=true]:border-danger";

export function Field({ label, error, children, hint, className, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string; htmlFor: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-[0.8rem] font-semibold text-fg">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-[0.8rem] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[0.78rem] text-fg-subtle">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, ComponentProps<"input">>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(inputClass, className)} {...p} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<"textarea">>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(inputClass, "min-h-36 resize-y", className)} {...p} />;
});

/** Campo trappola per bot (invisibile agli utenti e agli screen reader). */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>
        Sito web
        <input tabIndex={-1} autoComplete="off" name="website" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

export function Checkbox({ id, checked, onChange, children, error }: { id: string; checked: boolean; onChange: (v: boolean) => void; children: ReactNode; error?: string }) {
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[0.85rem] leading-relaxed text-fg-muted">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={Boolean(error) || undefined}
          className="mt-0.5 size-[1.1rem] shrink-0 cursor-pointer appearance-none rounded-md border border-line-strong bg-surface transition-colors checked:border-fg checked:bg-fg checked:bg-[url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M4 8.5l2.5 2.5L12 5.5' fill='none' stroke='%23F5F2EC' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>&quot;)] bg-center bg-no-repeat dark:checked:bg-[url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M4 8.5l2.5 2.5L12 5.5' fill='none' stroke='%230A161D' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>&quot;)]"
        />
        <span>{children}</span>
      </label>
      {error && (
        <p role="alert" className="mt-1.5 text-[0.8rem] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Lettura sicura della risposta JSON di un'API interna. */
export async function postJson<T = Record<string, unknown>>(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  let data: T & { error?: string; fields?: Record<string, string>; code?: string };
  try {
    data = (await res.json()) as typeof data;
  } catch {
    data = { error: "Risposta non valida dal server" } as typeof data;
  }
  return { ok: res.ok, status: res.status, data };
}
