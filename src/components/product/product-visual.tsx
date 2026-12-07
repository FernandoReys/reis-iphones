import Image from "next/image";
import type { ArtStyle } from "@/types/catalog";
import { DeviceArt } from "./device-art";
import { cn } from "@/utils/cn";

/** Foto enviada pelo painel ou, na falta dela, a ilustração na cor da variação. */
export function ProductVisual({
  imageUrl,
  alt,
  color,
  style,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
  className,
}: {
  imageUrl?: string | null;
  alt: string;
  color: string;
  style: ArtStyle;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (imageUrl) {
    return (
      <Image
        src={imageUrl}
        alt={alt}
        fill
        sizes={sizes}
        loading={priority ? "eager" : undefined}
        fetchPriority={priority ? "high" : undefined}
        className={cn("object-contain", className)}
      />
    );
  }
  return (
    <div className={cn("flex h-full w-full items-center justify-center py-[8%]", className)}>
      <DeviceArt color={color} style={style} title={alt} />
    </div>
  );
}
