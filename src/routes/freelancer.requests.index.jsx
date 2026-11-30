
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Image as ImageIcon, Loader2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  PageHeader,
  StatusBadge,
  EmptyState,
  DeviceIcon,
  ago,
} from "@/components/shared";

import { useFreelancerData } from "@/hooks/useFreelancerData";
import { getApiAssetUrl } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/freelancer/requests/")({
  head: () =>
    pageHead(
      "Available Requests",
      "Repair requests awaiting offers that match your services."
    ),
  component: Available,
});

function Available() {
  const {
    requests: all,
    myCategories,
    categoryName,
    getPendingOffer,
    loading,
    error,
    retry,
  } = useFreelancerData();

  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");

  const list = all
    .filter((r) => cat === "all" || r.categoryId === cat)
    .filter((r) =>
      `${r.title} ${r.description} ${r.deviceModel || ""}`
        .toLowerCase()
        .includes(q.trim().toLowerCase())
    )
    .sort((a, b) =>
      sort === "newest"
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt)
    );

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading requests…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load requests"
        description={error.message}
        action={<Button onClick={retry}>Try again</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Eligibility matched"
        title="Available repair requests"
        description={`Only awaiting-offer requests matching your ${myCategories
          .map((c) => c.name)
          .join(" and ")} services appear here.`}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Category">
          {[
            { id: "all", name: `All matching (${all.length})` },
            ...myCategories,
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={cat === c.id}
              onClick={() => setCat(c.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold",
                cat === c.id
                  ? "border-primary bg-primary-soft text-accent-foreground"
                  : "bg-card hover:bg-muted"
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input
              className="pl-9"
              placeholder="Search…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search requests"
            />
          </div>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-36" aria-label="Sort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="No matching requests"
          description="Try changing your filters or check again later."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => {
            const c = categoryName(r.categoryId);
            const mine = getPendingOffer(r.id);
            const photo = getApiAssetUrl(r.photos?.[0]);

            return (
              <article
                key={r.id}
                className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm"
              >
                <div className="relative flex h-28 items-center justify-center bg-primary-soft text-primary">
                  {photo ? (
                    <img
                      src={photo}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <DeviceIcon category={c} className="h-9 w-9" />
                  )}

                  <span className="absolute right-2 top-2">
                    <StatusBadge status={r.status} />
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="eyebrow">
                    {c} · posted {ago(r.createdAt)}
                  </p>

                  <h2 className="mt-1 font-semibold">{r.title}</h2>

                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {r.description}
                  </p>

                  <p className="mt-3 flex gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <ImageIcon className="h-3.5 w-3.5" aria-hidden />
                      {r.photos?.length ?? 0} photos
                    </span>

                    {mine && (
                      <span className="font-semibold text-primary">
                        You offered
                      </span>
                    )}
                  </p>

                  <Button variant="secondary" className="mt-4 w-full" asChild>
                    <Link
                      to="/freelancer/requests/$id"
                      params={{ id: r.id }}
                    >
                      View request details
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
