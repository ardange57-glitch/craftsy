"use client";

import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SERVICE_SORT_OPTIONS } from "@/lib/constants";
import type { Category } from "@/lib/types";

export function ServiceFilters({
  categories,
  q,
  category,
  sort,
}: {
  categories: Category[];
  q: string;
  category: string;
  sort: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const apply = (next: { q?: string; category?: string; sort?: string }) => {
    const merged = { q, category, sort, ...next };
    const params = new URLSearchParams();
    if (merged.q.trim()) params.set("q", merged.q.trim());
    if (merged.category) params.set("category", merged.category);
    if (merged.sort && merged.sort !== "popular") params.set("sort", merged.sort);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-card sm:flex-row sm:items-center">
      <form
        role="search"
        className="relative flex-1"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          apply({ q: String(formData.get("q") ?? "") });
        }}
      >
        <label htmlFor="service-search" className="sr-only">
          Search services
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id="service-search"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={80}
          placeholder="Search services, creators or skills"
          className="h-10 rounded-xl bg-muted pl-9"
        />
        <button type="submit" className="sr-only">
          Search
        </button>
      </form>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          value={category || "all"}
          onValueChange={(value) =>
            apply({ category: value === "all" ? "" : value })
          }
        >
          <SelectTrigger className="h-10 w-full rounded-xl sm:w-44" aria-label="Filter by category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((item) => (
                <SelectItem key={item.id} value={item.slug}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={(value) => apply({ sort: value })}>
          <SelectTrigger className="h-10 w-full rounded-xl sm:w-44" aria-label="Sort services">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {SERVICE_SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {q || category || sort !== "popular" ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 shrink-0"
          onClick={() => router.push(pathname, { scroll: false })}
        >
          Clear
        </Button>
      ) : null}
    </div>
  );
}
