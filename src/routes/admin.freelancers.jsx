
import {
  createFileRoute,
  Link,
} from "@tanstack/react-router";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  PageHeader,
  StatusBadge,
  RatingLine,
  Stars,
  initials,
  EmptyState,
  fmtDate,
} from "@/components/shared";

import { useAdminFreelancers } from "@/hooks/useAdminFreelancers";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/freelancers")({
  head: () =>
    pageHead(
      "Freelancer Profiles",
      "Review freelance repair provider profiles and services."
    ),

  component: Freelancers,
});

function Freelancers() {
  const [selectedId, setSelectedId] = useState(null);

  const {
    freelancers,
    categoryName,
    loading,
    error,
    retry,
  } = useAdminFreelancers();

  const selected =
    freelancers.find(
      (freelancer) => freelancer.id === selectedId
    ) ?? null;

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
      >
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading freelancer profiles…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load freelancer profiles"
        description={error.message}
        action={
          <Button onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Freelancer Profiles & Services"
        description="Profile information, offered categories and public ratings."
      />

      {freelancers.length === 0 ? (
        <EmptyState
          title="No freelancer profiles found"
          description="Registered repair providers will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {freelancers.map((f) => (
            <div
              key={f.id}
              className="rounded-xl border bg-card p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-navy-foreground">
                  {initials(f.name)}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {f.name}
                  </p>

                  <RatingLine
                    average={f.averageRating ?? 0}
                    count={f.ratingCount ?? 0}
                  />
                </div>

                <StatusBadge status={f.status} />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(f.categoryIds ?? []).map((id) => (
                  <StatusBadge
                    key={id}
                    status={categoryName(id)}
                    tone="teal"
                  />
                ))}
              </div>

              <p className="mt-3 text-xs text-muted-foreground">
                {f.requestCount ?? 0} assigned repairs
              </p>

              {(f.unresolvedReports ?? 0) > 0 && (
                <p className="mt-2 text-xs font-semibold text-destructive">
                  {f.unresolvedReports} unresolved report(s)
                </p>
              )}

              <Button
                size="sm"
                variant="outline"
                className="mt-4 w-full"
                onClick={() => setSelectedId(f.id)}
              >
                View profile
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={!!selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selected?.name || "Freelancer profile"}
            </DialogTitle>
          </DialogHeader>

          {selected ? (
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <RatingLine
                  average={selected.averageRating ?? 0}
                  count={selected.ratingCount ?? 0}
                />

                <StatusBadge status={selected.status} />
              </div>

              <p className="text-muted-foreground">
                {selected.bio || "No bio."}
              </p>

              <dl className="grid grid-cols-3 gap-2">
                <dt className="text-muted-foreground">
                  City
                </dt>

                <dd className="col-span-2">
                  {selected.city || "—"}
                </dd>

                <dt className="text-muted-foreground">
                  Email
                </dt>

                <dd className="col-span-2 break-all">
                  {selected.email}
                </dd>

                <dt className="text-muted-foreground">
                  Phone
                </dt>

                <dd className="col-span-2">
                  {selected.phone || "—"}
                </dd>

                <dt className="text-muted-foreground">
                  Assigned repairs
                </dt>

                <dd className="col-span-2">
                  {selected.requestCount ?? 0}
                </dd>

                <dt className="text-muted-foreground">
                  Unresolved reports
                </dt>

                <dd className="col-span-2">
                  {selected.unresolvedReports ?? 0}
                </dd>
              </dl>

              <div>
                <p className="mb-2 font-semibold">
                  Repair categories
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(selected.categoryIds ?? []).map((id) => (
                    <StatusBadge
                      key={id}
                      status={categoryName(id)}
                      tone="teal"
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 font-semibold">
                  Reviews ({selected.ratingCount ?? 0})
                </p>

                {(selected.reviews ?? []).length === 0 ? (
                  <p className="text-muted-foreground">
                    No reviews yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selected.reviews.map((review) => (
                      <div
                        key={review.id}
                        className="rounded-lg bg-muted p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Stars value={review.rating} />

                          <span className="text-xs text-muted-foreground">
                            {fmtDate(review.createdAt)}
                          </span>
                        </div>

                        {review.text && (
                          <p className="mt-2">
                            {review.text}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 border-t pt-3">
                <Button
                  size="sm"
                  variant="outline"
                  asChild
                >
                  <Link to="/admin/reports">
                    Moderation queue
                  </Link>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  asChild
                >
                  <Link to="/admin/users">
                    Manage account
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">
              Freelancer profile is unavailable.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
