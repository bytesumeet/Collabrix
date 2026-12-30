import { cn } from "@/lib/utils";

interface CollabrixLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function CollabrixLogo({
  className,
  showWordmark = true,
}: CollabrixLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="size-4.5"
        >
          <rect
            x="9.5"
            y="9.5"
            width="9.5"
            height="9.5"
            rx="2.75"
            fill="currentColor"
            fillOpacity="0.48"
          />
          <rect
            x="5"
            y="5"
            width="9.5"
            height="9.5"
            rx="2.75"
            fill="currentColor"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-heading text-lg font-semibold tracking-tight text-foreground">
          Collabrix
        </span>
      )}
    </span>
  );
}
