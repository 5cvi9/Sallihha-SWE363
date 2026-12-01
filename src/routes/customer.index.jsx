import {
  createFileRoute,
  Link,
} from "@tanstack/react-router";

import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  PlusCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  PageHeader,
  StatCard,
  Panel,
  StatusBadge,
  StageLabel,
  EmptyState,
  DeviceIcon,
  ago,
} from "@/components/shared";

import {
  useCustomerData,
} from "@/hooks/useCustomerData";

import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/customer/")({
  head: () =>
    pageHead(
      "Customer dashboard",
      "Overview of your repair requests, offers and repairs in progress."
    ),

  component: CustomerDashboard,
});

function CustomerDashboard() {
  const {
    currentUser,
    requests,
    offers,
    categoryName,
    loading,
    error,
    retry,
  } = useCustomerData();

  const mine = requests.filter(
    (request) => !request.removed
  );

  const awaiting = mine.filter(
    (request) =>
      request.status === "Awaiting Offers"
  );

  const inProgress = mine.filter(
    (request) =>
      request.status === "In Progress"
  );

  const decision = mine.filter(
    (request) =>
      request.status === "Awaiting Customer Decision"
  );

  const closed = mine.filter(
    (request) =>
      request.status === "Closed"
  );

  const pendingOffers = offers.filter(
    (offer) =>
      offer.status === "Pending" &&
      awaiting.some(
        (request) =>
          request.id === offer.requestId
      )
  ).length;

  const active = [
    ...decision,
    ...inProgress,
    ...awaiting,
  ];

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={`Hello, ${
          currentUser?.name?.split(" ")[0] ||
          "Customer"
        }`}
        description="Here's what's happening with your devices."
        actions={
          <Button asChild>
            <Link to="/customer/requests/new">
              <PlusCircle
                className="h-4 w-4"
                aria-hidden
              />
              New repair request
            </Link>
          </Button>
        }
      />

      {loading ? (
        <Panel>
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
          >
            <Loader2
              className="h-5 w-5 animate-spin"
              aria-hidden
            />

            Loading your repair requests…
          </div>
        </Panel>
      ) : error ? (
        <Panel>
          <EmptyState
            icon={
              <AlertCircle className="h-5 w-5" />
            }
            title="Unable to load your dashboard"
            description={
              error.message ||
              "Please try again."
            }
            action={
              <Button
                variant="outline"
                onClick={retry}
              >
                Try again
              </Button>
            }
          />
        </Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Awaiting offers"
              value={awaiting.length}
              icon={
                <Clock className="h-4 w-4" />
              }
            />

            <StatCard
              label="New offers"
              value={pendingOffers}
              hint="Waiting for your decision"
              icon={
                <ClipboardList className="h-4 w-4" />
              }
            />

            <StatCard
              label="In progress"
              value={inProgress.length}
              icon={
                <Wrench className="h-4 w-4" />
              }
            />

            <StatCard
              label="Closed"
              value={closed.length}
              icon={
                <CheckCircle2 className="h-4 w-4" />
              }
            />
          </div>

          <Panel
            className="mt-6"
            title="Active requests"
            action={
              <Link
                to="/customer/requests"
                className="text-sm font-medium text-primary hover:underline"
              >
                View all
              </Link>
            }
          >
            {active.length === 0 ? (
              <EmptyState
                title="No active requests"
                description="Post a repair request to start receiving offers."
                action={
                  <Button asChild>
                    <Link to="/customer/requests/new">
                      New repair request
                    </Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y">
                {active.map((request) => {
                  const offerCount =
                    offers.filter(
                      (offer) =>
                        offer.requestId === request.id &&
                        offer.status === "Pending"
                    ).length;

                  const category = categoryName(
                    request.categoryId
                  );

                  return (
                    <li key={request.id}>
                      <Link
                        to="/customer/requests/$id"
                        params={{ id: request.id }}
                        className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-2 py-3 hover:bg-muted"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                          <DeviceIcon
                            category={category}
                            className="h-5 w-5"
                          />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">
                            {request.title}
                          </span>

                          <span className="block text-xs text-muted-foreground">
                            {request.id} · {category} ·
                            posted {ago(request.createdAt)}
                          </span>
                        </span>

                        <span className="ml-auto flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-end">
                          {request.status ===
                          "In Progress" ? (
                            <StageLabel
                              stage={request.stage}
                            />
                          ) : request.status ===
                            "Awaiting Customer Decision" ? (
                            <span className="text-xs font-semibold text-warning">
                              Choose outcome
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              {offerCount} offer
                              {offerCount === 1
                                ? ""
                                : "s"}
                            </span>
                          )}

                          <StatusBadge
                            status={request.status}
                          />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </>
      )}
    </>
  );
}
