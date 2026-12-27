import Image from "next/image";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AppLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9 p-1 rounded-xl",
  md: "h-10 w-10 p-1 rounded-xl",
  lg: "h-11 w-11 p-1 rounded-xl",
} as const;

const IMAGE_SIZES = {
  sm: 28,
  md: 32,
  lg: 36,
} as const;

export function AppLogo({ size = "md", className }: AppLogoProps) {
  const px = IMAGE_SIZES[size];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ring-1 ring-slate-200/90 dark:ring-white/15",
        SIZE_CLASSES[size],
        className
      )}
    >
      <Image
        src="/icons/logo.png"
        alt={APP_NAME}
        width={px}
        height={px}
        priority
        className="h-full w-full object-contain"
      />
    </span>
  );
}
