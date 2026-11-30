
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Search,
  Send,
  Wrench,
  Star,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  PageHeader,
  StatCard,
  Panel,
  StageLabel,
  EmptyState,
  DeviceIcon,
} from "@/components/shared";

import { useFreelancerData } from "@/hooks/useFreelancerData";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/freelancer/")({
  head: () =>
    pageHead(
      "Repair provider dashboard",
      "Your matching requests, offers and assigned repairs."
    ),
  component: FreelancerDashboard,
});

function FreelancerDashboard() {
  const {
    currentUser,
    profile,
    requests,
    pendingOffers,
    activeRepairs,
    myCategories,
    rating,
    categoryName,
    loading,
    error,
    retry,
  } = useFreelancerData();

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
      >
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading dashboard…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load dashboard"
        description={error.message}
        action={
          <Button onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  }

  const me = profile ?? currentUser;

  if (!me) return null;

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome, ${me.name.split(" ")[0]}`}
        description={`You offer: ${myCategories
          .map((category) => category.name)
          .join(", ")}`}
        actions={
          <Button asChild>
            <Link to="/freelancer/requests">
              <Search className="h-4 w-4" aria-hidden />
              Browse requests
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Matching requests"
          value={requests.length}
          icon={<Search className="h-4 w-4" />}
        />

        <StatCard
          label="Pending offers"
          value={pendingOffers.length}
          icon={<Send className="h-4 w-4" />}
        />

        <StatCard
          label="Active repairs"
          value={activeRepairs.length}
          icon={<Wrench className="h-4 w-4" />}
        />

        <StatCard
          label="Rating"
          value={
            rating.count
              ? Number(rating.average).toFixed(1)
              : "—"
          }
          hint={`${rating.count} ${
            rating.count === 1 ? "review" : "reviews"
          }`}
          icon={<Star className="h-4 w-4" />}
        />
      </div>

      <Panel
        className="mt-6"
        title="Repairs in progress"
        action={
          <Link
            to="/freelancer/repairs"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all
          </Link>
        }
      >
        {activeRepairs.length === 0 ? (
          <EmptyState
            title="No active repairs"
            description="When a customer accepts your offer, the repair appears here."
          />
        ) : (
          <ul className="divide-y">
            {activeRepairs.map((repair) => (
              <li key={repair.id}>
                <Link
                  to="/freelancer/repairs/$id"
                  params={{ id: repair.id }}
                  className="flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-muted"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <DeviceIcon
                      category={categoryName(
                        repair.categoryId
                      )}
                      className="h-5 w-5"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">
                      {repair.title}
                    </span>

                    <span className="block text-xs text-muted-foreground">
                      {repair.deviceModel ||
                        categoryName(repair.categoryId)}
                    </span>
                  </span>

                  {repair.status === "In Progress" ? (
                    <StageLabel stage={repair.stage} />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Customer is choosing the outcome
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
