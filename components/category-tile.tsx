import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { pluralize } from "@/lib/format";
import type { Category } from "@/lib/types";

export function CategoryTile({ category }: { category: Category }) {
  return (
    <Link
      href={`/categories/${category.slug}`}
      className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card outline-none transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-col sm:items-start sm:gap-4 sm:p-5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
        <CategoryIcon name={category.icon} className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col gap-1 sm:gap-1.5">
        <span className="font-heading text-sm font-bold leading-snug sm:text-base">
          {category.name}
        </span>
        <span className="text-xs text-muted-foreground">
          {pluralize(category.serviceCount, "service")}
        </span>
      </span>
    </Link>
  );
}
