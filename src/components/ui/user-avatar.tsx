import { getInitials, getPresetById } from "@/lib/avatarPresets";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  avatarUrl?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-16 w-16 text-lg",
} as const;

export function UserAvatar({
  avatarUrl,
  name,
  size = "sm",
  className,
}: UserAvatarProps) {
  const preset = getPresetById(avatarUrl);
  const initials = getInitials(name);

  if (avatarUrl && !preset) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={avatarUrl}
        alt={name ? `${name} avatar` : "Profile avatar"}
        className={cn(
          "rounded-full object-cover border border-border shrink-0",
          SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }

  const active = preset ?? {
    bg: "#24211F",
    fg: "#F5F0E8",
    ring: "#B89A70",
  };

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center justify-center rounded-full font-serif font-medium tracking-wider shrink-0 border",
        SIZE_CLASSES[size],
        className,
      )}
      style={{
        backgroundColor: active.bg,
        color: active.fg,
        borderColor: active.ring,
      }}
    >
      {initials}
    </span>
  );
}
