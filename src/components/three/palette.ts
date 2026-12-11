/** Palette della scena 3D per giorno (tema chiaro) e notte (tema scuro). */
export const SCENE = {
  day: {
    skyTop: "#AEDEE5",
    skyBottom: "#F5F2EC",
    sun: "#FFFFFF",
    halo: "#FFF6E3",
    hills: ["#D0EDF0", "#AED9E0", "#89BBC8", "#6093AC", "#3B6A82", "#2F5A70"],
    cypress: "#1E3E4F",
    arch: "#E2F6F8",
    archGlow: "#000000",
    light: 1.6,
    stars: 0,
  },
  night: {
    skyTop: "#050D12",
    skyBottom: "#19373E",
    sun: "#E6F7F9",
    halo: "#9ECAD1",
    hills: ["#2A4A5B", "#22404F", "#1B3544", "#152C39", "#10232E", "#0B1A22"],
    cypress: "#07121A",
    arch: "#B4D9DF",
    archGlow: "#24485A",
    light: 0.55,
    stars: 1,
  },
} as const;

export type ScenePalette = (typeof SCENE)["day"] | (typeof SCENE)["night"];
