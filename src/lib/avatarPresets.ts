export interface AvatarPreset {
  id: string;
  label: string;
  bg: string;
  fg: string;
  ring: string;
  accent: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "preset:espresso",
    label: "Espresso Silk",
    bg: "#24211F",
    fg: "#F5F0E8",
    ring: "#B89A70",
    accent: "✦",
  },
  {
    id: "preset:champagne",
    label: "Warm Champagne",
    bg: "#D5C0A3",
    fg: "#24211F",
    ring: "#8F7248",
    accent: "◆",
  },
  {
    id: "preset:gold",
    label: "Brushed Gold",
    bg: "#8F7248",
    fg: "#FFFFFF",
    ring: "#F5F0E8",
    accent: "✧",
  },
  {
    id: "preset:ivory",
    label: "Ivory Atelier",
    bg: "#F5F0E8",
    fg: "#24211F",
    ring: "#8F7248",
    accent: "❖",
  },
  {
    id: "preset:cognac",
    label: "Cognac Calfskin",
    bg: "#6E472B",
    fg: "#F5F0E8",
    ring: "#D5C0A3",
    accent: "◈",
  },
  {
    id: "preset:noir",
    label: "Midnight Noir",
    bg: "#141211",
    fg: "#D5C0A3",
    ring: "#8F7248",
    accent: "✿",
  },
];

export function getPresetById(value?: string | null): AvatarPreset | undefined {
  if (!value) return undefined;
  return AVATAR_PRESETS.find((p) => p.id === value);
}

export function getInitials(name?: string | null): string {
  const clean = (name ?? "").trim();
  if (!clean) return "HL";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}
