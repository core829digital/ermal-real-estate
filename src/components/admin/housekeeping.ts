import type { HousekeepingStatus } from "@/lib/data/operations";

/** Etichette e toni condivisi tra pagine server e controlli client. */
export const HK_LABEL: Record<HousekeepingStatus, string> = {
  dirty: "Da pulire",
  in_progress: "In corso",
  clean: "Pulita",
  inspected: "Pronta",
};
export const HK_TONE: Record<HousekeepingStatus, string> = {
  dirty: "bg-danger/12 text-danger",
  in_progress: "bg-warning/15 text-warning",
  clean: "bg-brand/15 text-brand-fg",
  inspected: "bg-success/12 text-success",
};
export const HK_ORDER: HousekeepingStatus[] = ["dirty", "in_progress", "clean", "inspected"];
