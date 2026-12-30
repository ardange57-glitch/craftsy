import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M15.6 6c.95 4.85 2.55 6.45 7.4 7.4-4.85.95-6.45 2.55-7.4 7.4-.95-4.85-2.55-6.45-7.4-7.4 4.85-.95 6.45-2.55 7.4-7.4Z"
        className="fill-primary-foreground"
      />
      <circle cx="23.4" cy="23.4" r="2.3" className="fill-primary-foreground" fillOpacity="0.9" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  markClassName,
}: {
  href?: string;
  className?: string;
  markClassName?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
      aria-label="Craftsy — home"
    >
      <LogoMark className={markClassName} />
      <span className="font-heading text-xl font-extrabold leading-none tracking-tight">
        Craftsy
      </span>
    </Link>
  );
}
