import { useId } from "react";
import type { ArtStyle } from "@/types/catalog";
import { isLight, shade } from "@/utils/color";
import { cn } from "@/utils/cn";

/**
 * Ilustração vetorial neutra de um smartphone (traseira), usada quando o produto
 * ainda não tem fotos enviadas pelo painel. Não reproduz marcas nem logotipos.
 */
export function DeviceArt({
  color = "#d1d5db",
  style = "standard",
  className,
  title,
}: {
  color?: string;
  style?: ArtStyle;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const light = isLight(color);
  const edge = shade(color, light ? -0.18 : 0.12);
  const glass = shade(color, light ? -0.06 : 0.06);
  const lensRing = light ? "#1f2937" : "#0b0f19";

  const lens = (cx: number, cy: number, r = 15) => (
    <g key={`${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={r + 3.5} fill={shade(color, light ? -0.12 : 0.18)} />
      <circle cx={cx} cy={cy} r={r} fill={lensRing} />
      <circle cx={cx} cy={cy} r={r * 0.55} fill={`url(#lens-${id})`} />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.3} r={r * 0.16} fill="#ffffff" opacity={0.55} />
    </g>
  );

  return (
    <svg
      viewBox="0 0 220 440"
      role="img"
      aria-label={title ?? "Ilustração do aparelho"}
      className={cn("h-full w-auto drop-shadow-[0_30px_40px_rgb(15_23_42/0.22)]", className)}
    >
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(color, 0.18)} />
          <stop offset="0.55" stopColor={color} />
          <stop offset="1" stopColor={shade(color, -0.12)} />
        </linearGradient>
        <linearGradient id={`shine-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`lens-${id}`}>
          <stop offset="0" stopColor="#3b4a6b" />
          <stop offset="1" stopColor="#05070c" />
        </radialGradient>
      </defs>

      <rect x="4" y="4" width="212" height="432" rx="40" fill={edge} />
      <rect x="9" y="9" width="202" height="422" rx="36" fill={`url(#body-${id})`} />
      <rect x="9" y="9" width="202" height="422" rx="36" fill={`url(#shine-${id})`} transform="skewX(-12) translate(40 0)" opacity="0.7" />

      {style === "air" && (
        <g>
          <rect x="18" y="22" width="184" height="62" rx="26" fill={glass} stroke={edge} strokeWidth="1.5" />
          {lens(52, 53, 16)}
          <circle cx="92" cy="53" r="5" fill={shade(color, light ? -0.25 : 0.25)} />
        </g>
      )}

      {style === "standard" && (
        <g>
          <rect x="20" y="20" width="84" height="104" rx="26" fill={glass} stroke={edge} strokeWidth="1.5" />
          {lens(50, 50)}
          {lens(74, 94)}
          <circle cx="86" cy="42" r="5" fill="#f8fafc" opacity={0.75} />
        </g>
      )}

      {style === "pro" && (
        <g>
          <rect x="18" y="18" width="122" height="122" rx="32" fill={glass} stroke={edge} strokeWidth="1.5" />
          {lens(52, 52, 19)}
          {lens(52, 106, 19)}
          {lens(104, 79, 19)}
          <circle cx="112" cy="40" r="6" fill="#f8fafc" opacity={0.75} />
          <circle cx="112" cy="118" r="5" fill={shade(color, light ? -0.3 : 0.3)} />
        </g>
      )}

      <rect x="216" y="120" width="2.5" height="62" rx="1.25" fill={edge} />
      <rect x="1.5" y="104" width="2.5" height="30" rx="1.25" fill={edge} />
      <rect x="1.5" y="146" width="2.5" height="48" rx="1.25" fill={edge} />
    </svg>
  );
}
