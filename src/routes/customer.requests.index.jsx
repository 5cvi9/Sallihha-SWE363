import {
  createFileRoute,
  Link,
} from "@tanstack/react-router";

import { useState } from "react";

import {
  PlusCircle,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  PageHeader,
  StatusBadge,
  StageLabel,
  EmptyState,
  DeviceIcon,
  fmtDate,
} from "@/components/shared";

import {
  useCustomerData,
} from "@/hooks/useCustomerData";

import { getApiAssetUrl } from "@/lib/api";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute(
  "/customer/requests/"
)({
  head: () =>
    pageHead(
      "My Repair Requests",
      "All repair requests you have posted on Sallihha."
    ),

  component: MyRequests,
});

function RequestPhoto({ request, category }) {
  const [failed, setFailed] = useState(false);

  const photoUrl = getApiAssetUrl(
    request.photos?.[0]
  );

  if (!photoUrl || failed) {
    return (
      <DeviceIcon
        category={category}
        className="h-9 w-9"
      />
    );
  }

  return (
    <img
      src={photoUrl}
      alt={request.title}
      className="h-full w-full object-cover"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function MyRequests() {
  const {
    requests,
    offers,
    categoryName,
    loading,
    error,
    retry,
  } = useCustomerData();

  const [tab, setTab] = useState("all");

  const mine = requests;

  const list = mine.filter(
    (request) =>
      tab === "all" ||
      request.status === tab
  );

  return (
    <>
      <PageHeader
        title="My Repair Requests"
        description="Open a request to compare offers or track its progress."
        actions={
          <Button asChild>
            <Link to="/customer/requests/new">
              <PlusCircle
                className="h-4 w-4"
                aria-hidden
              />
              New request
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border bg-card py-12 text-sm text-muted-foreground"
        >
          <Loader2
            className="h-5 w-5 animate-spin"
            aria-hidden
          />

          Loading repair requests…
        </div>
      ) : error ? (
        <EmptyState
          icon={
            <AlertCircle className="h-5 w-5" />
          }
          title="Unable to load repair requests"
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
      ) : (
        <>
          <Tabs
            value={tab}
            onValueChange={setTab}
            className="mb-4"
          >
            <TabsList className="flex-wrap">
              <TabsTrigger value="all">
                All ({mine.length})
              </TabsTrigger>

              <TabsTrigger value="Awaiting Offers">
                Awaiting Offers
              </TabsTrigger>

              <TabsTrigger value="In Progress">
                In Progress
              </TabsTrigger>

              <TabsTrigger value="Awaiting Customer Decision">
                Decision Needed
              </TabsTrigger>

              <TabsTrigger value="Closed">
                Closed
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {list.length === 0 ? (
            <EmptyState
              title="No requests here"
              description="Requests you post will appear in this list."
              action={
                <Button asChild>
                  <Link to="/customer/requests/new">
                    Post a repair request
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((request) => {
                const category = categoryName(
                  request.categoryId
                );

                const offerCount =
                  offers.filter(
                    (offer) =>
                      offer.requestId === request.id &&
                      offer.status !== "Withdrawn"
                  ).length;

                return (
                  <Link
                    key={request.id}
                    to="/customer/requests/$id"
                    params={{ id: request.id }}
                    className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="relative flex h-28 items-center justify-center bg-primary-soft text-primary">
                      <RequestPhoto
                        request={request}
                        category={category}
                      />

                      <span className="absolute right-2 top-2">
                        <StatusBadge
                          status={
                            request.removed
                              ? "Removed"
                              : request.status
                          }
                        />
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <p className="eyebrow break-all">
                        {category} · {request.id}
                      </p>

                      <p className="mt-1 font-semibold group-hover:text-primary">
                        {request.title}
                      </p>

                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {request.description}
                      </p>

                      <div className="mt-auto flex items-center justify-between pt-3 text-xs text-muted-foreground">
                        <span>
                          {fmtDate(request.createdAt)}
                        </span>

                        <span>
                          {request.removed ? (
                            "Unavailable"
                          ) : request.status ===
                            "In Progress" ? (
                            <StageLabel
                              stage={request.stage}
                            />
                          ) : request.status ===
                            "Awaiting Customer Decision" ? (
                            <span className="font-semibold text-warning">
                              Decision needed
                            </span>
                          ) : request.status ===
                            "Closed" ? (
                            request.outcome
                          ) : (
                            `${offerCount} offer${offerCount === 1
                              ? ""
                              : "s"
                            }`
                          )}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </>
  );
}
