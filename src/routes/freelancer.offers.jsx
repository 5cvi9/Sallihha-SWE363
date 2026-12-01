
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  PageHeader,
  StatusBadge,
  EmptyState,
  fmtDate,
  sar,
} from "@/components/shared";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useFreelancerData } from "@/hooks/useFreelancerData";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/freelancer/offers")({
  head: () =>
    pageHead(
      "My Offers",
      "Offers you have sent to customers and their status."
    ),
  component: MyOffers,
});

function MyOffers() {
  const {
    offers,
    requests,
    repairs,
    categoryName,
    withdrawOffer,
    loading,
    error,
    busy,
    retry,
  } = useFreelancerData();

  const [tab, setTab] = useState("all");
  const [selectedOffer, setSelectedOffer] = useState(null);

  const mine = [...offers].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const list = mine.filter(
    (o) => tab === "all" || o.status === tab
  );

  const confirmWithdraw = async () => {
    if (!selectedOffer || busy) return;

    const offerId = selectedOffer.id;

    try {
      await withdrawOffer(offerId);
      toast.success("Offer withdrawn");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSelectedOffer(null);
    }
  };

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading offers…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load offers"
        description={error.message}
        action={<Button onClick={retry}>Try again</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="My Offers"
        description="Track the offers you've sent."
        actions={
          <Button asChild>
            <Link to="/freelancer/requests">
              Browse requests
            </Link>
          </Button>
        }
      />

      <Tabs
        value={tab}
        onValueChange={setTab}
        className="mb-4"
      >
        <TabsList className="flex-wrap">
          {[
            "all",
            "Pending",
            "Accepted",
            "Not Selected",
            "Rejected",
            "Withdrawn",
          ].map((t) => (
            <TabsTrigger key={t} value={t}>
              {t === "all" ? `All (${mine.length})` : t}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {list.length === 0 ? (
        <EmptyState
          title="No offers here"
          description="Browse available requests to send your first offer."
          action={
            <Button asChild>
              <Link to="/freelancer/requests">
                Browse requests
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">Request</th>
                <th className="p-3">Price</th>
                <th className="hidden p-3 sm:table-cell">Sent</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {list.map((o) => {
                const request = requests.find(
                  (r) => r.id === o.requestId
                );

                const repair = repairs.find(
                  (r) => r.id === o.requestId
                );

                const r = repair ?? request;

                const title =
                  r?.title ||
                  o.requestTitle ||
                  "Repair request";

                const link =
                  o.status === "Accepted" && repair ? (
                    <Link
                      to="/freelancer/repairs/$id"
                      params={{ id: o.requestId }}
                      className="font-semibold hover:text-primary"
                    >
                      {title}
                    </Link>
                  ) : o.status === "Pending" && request ? (
                    <Link
                      to="/freelancer/requests/$id"
                      params={{ id: o.requestId }}
                      className="font-semibold hover:text-primary"
                    >
                      {title}
                    </Link>
                  ) : (
                    <span className="font-semibold">
                      {title}
                    </span>
                  );

                return (
                  <tr key={o.id} className="border-t">
                    <td className="p-3">
                      {link}

                      <span className="block break-all text-xs text-muted-foreground">
                        {r?.categoryId
                          ? `${categoryName(r.categoryId)} · `
                          : ""}
                        {o.requestId}
                      </span>
                    </td>

                    <td className="whitespace-nowrap p-3 font-semibold">
                      {sar(o.price)}
                    </td>

                    <td className="hidden p-3 sm:table-cell">
                      {fmtDate(o.createdAt)}
                    </td>

                    <td className="p-3">
                      <StatusBadge status={o.status} />
                    </td>

                    <td className="p-3">
                      {o.status === "Pending" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setSelectedOffer(o)}
                        >
                          Withdraw
                        </Button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!selectedOffer}
        onOpenChange={(open) => {
          if (!open) setSelectedOffer(null);
        }}
        title="Withdraw this offer?"
        description="The customer will no longer be able to accept this offer. You can submit a new offer if the request is still available."
        confirmLabel="Withdraw offer"
        destructive
        onConfirm={confirmWithdraw}
      />
    </>
  );
}
