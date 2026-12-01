
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Info, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  PageHeader,
  Panel,
  StatusBadge,
  EmptyState,
  PhotoStrip,
  FieldError,
  DeviceIcon,
  fmtDateTime,
  sar,
} from "@/components/shared";

import { BackLink } from "@/components/layout/AppShell";
import {
  useFreelancerData,
  freelancerKeys,
} from "@/hooks/useFreelancerData";

import { freelancerApi } from "@/lib/sallihhaApi";
import { getApiAssetUrl, getFormErrors } from "@/lib/api";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/freelancer/requests/$id")({
  head: ({ params }) =>
    pageHead(`Request ${params.id}`, "Repair request details and offer form."),
  component: RequestForProvider,
});

function RequestForProvider() {
  const { id } = Route.useParams();

  const {
    currentUser,
    categoryName,
    getPendingOffer,
    submitOffer,
    withdrawOffer,
    loading,
    error,
    busy,
    retry,
  } = useFreelancerData();

  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [showForm, setShowForm] = useState(false);

  const requestQuery = useQuery({
    queryKey: freelancerKeys.request(currentUser?.id, id),
    queryFn: async () => {
      const response = await freelancerApi.getRequest(id);
      return response.data.request;
    },
    enabled: !!id && currentUser?.role === "freelancer",
    staleTime: 0,
    retry: false,
  });

  const req = requestQuery.data;
  const myOffer = getPendingOffer(id);

  const submit = async (e) => {
    e.preventDefault();
    if (busy || myOffer || !req) return;

    const p = Number(price);
    const nextErrors = {};

    if (
      !price.trim() ||
      !Number.isFinite(p) ||
      p < 0.01 ||
      p > 100000
    ) {
      nextErrors.price = "Enter a price between 0.01 and 100000 SAR.";
    }

    if (note.trim().length > 500) {
      nextErrors.note = "Note must be 500 characters or fewer.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    try {
      await submitOffer({
        requestId: id,
        input: {
          price: p,
          note: note.trim(),
        },
      });

      setShowForm(false);
      setPrice("");
      setNote("");
      setErrors({});

      toast.success("Offer sent", {
        description: "The customer can now see your offer.",
      });
    } catch (err) {
      setErrors(getFormErrors(err));
    }
  };

  const withdraw = async () => {
    if (busy || !myOffer) return;

    try {
      await withdrawOffer(myOffer.id);
      toast.success("Offer withdrawn");
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading || (currentUser && requestQuery.isPending)) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading request…
      </div>
    );
  }

  if (!currentUser) return null;

  if (error || requestQuery.error) {
    const failure = error || requestQuery.error;

    return (
      <>
        <BackLink to="/freelancer/requests">Available Requests</BackLink>
        <EmptyState
          title={failure.status === 404 ? "Request not available" : "Unable to load request"}
          description={failure.message}
          action={
            <Button
              variant="outline"
              onClick={() => {
                retry();
                requestQuery.refetch();
              }}
            >
              Try again
            </Button>
          }
        />
      </>
    );
  }

  if (!req || req.removed || req.status !== "Awaiting Offers") {
    return (
      <>
        <BackLink to="/freelancer/requests">Available Requests</BackLink>
        <EmptyState
          title="Request not available"
          description="This request is no longer accepting offers."
        />
      </>
    );
  }

  const cat = categoryName(req.categoryId);
  const photos = (req.photos ?? []).map(getApiAssetUrl).filter(Boolean);

  return (
    <div className="mx-auto max-w-4xl">
      <BackLink to="/freelancer/requests">Available Requests</BackLink>

      <PageHeader
        eyebrow={`${cat} · ${req.id}`}
        title={req.title}
        description={`Posted ${fmtDateTime(req.createdAt)}`}
        actions={<StatusBadge status={req.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Request details" className="lg:col-span-3">
          <PhotoStrip photos={photos} category={cat} />

          {req.deviceModel && (
            <p className="mt-4 text-sm">
              <span className="text-muted-foreground">Device:</span>{" "}
              <strong>{req.deviceModel}</strong>
            </p>
          )}

          <p className="mt-3 text-sm leading-relaxed">
            {req.description}
          </p>
        </Panel>

        <div className="lg:col-span-2">
          {myOffer ? (
            <Panel>
              <div className="flex items-start gap-3 text-success">
                <CheckCircle2 className="h-5 w-5" aria-hidden />
                <div>
                  <p className="font-semibold">Offer sent</p>
                  <p className="text-sm text-muted-foreground">
                    Your offer of{" "}
                    <strong className="text-foreground">
                      {sar(myOffer.price)}
                    </strong>{" "}
                    is waiting for the customer.
                  </p>
                </div>
              </div>

              {myOffer.note && (
                <p className="mt-3 rounded-lg bg-muted p-3 text-sm">
                  {myOffer.note}
                </p>
              )}

              <p className="mt-3 flex gap-2 rounded-lg bg-primary-soft p-3 text-xs text-accent-foreground">
                <Info className="h-4 w-4 shrink-0" aria-hidden />
                One active offer per request. Withdraw this offer if you want to send a new one.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={withdraw}
                >
                  {busy ? "Withdrawing…" : "Withdraw offer"}
                </Button>

                <Button variant="ghost" size="sm" asChild>
                  <Link to="/freelancer/offers">My Offers</Link>
                </Button>
              </div>
            </Panel>
          ) : !showForm ? (
            <Panel title="Interested in this repair?">
              <p className="text-sm text-muted-foreground">
                Send the customer a clear price estimate.
              </p>

              <Button
                className="mt-4 w-full"
                onClick={() => setShowForm(true)}
              >
                Submit offer
              </Button>
            </Panel>
          ) : (
            <Panel title="Send a repair offer">
              <div className="mb-4 flex items-center gap-3 rounded-lg border p-3">
                <DeviceIcon category={cat} className="h-5 w-5 text-primary" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                  {req.title}
                </span>
              </div>

              <form onSubmit={submit} noValidate className="space-y-4">
                <div>
                  <Label htmlFor="price">Proposed price *</Label>

                  <div className="mt-1.5 flex">
                    <span className="flex items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm font-semibold text-muted-foreground">
                      SAR
                    </span>

                    <Input
                      id="price"
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      max="100000"
                      step="0.01"
                      className="rounded-l-none"
                      value={price}
                      disabled={busy}
                      onChange={(e) => setPrice(e.target.value)}
                      aria-invalid={!!errors.price}
                    />
                  </div>

                  <FieldError id="price-err" message={errors.price} />
                </div>

                <div>
                  <div className="flex justify-between">
                    <Label htmlFor="note">Note to customer</Label>
                    <span className="text-xs text-muted-foreground">Optional</span>
                  </div>

                  <Textarea
                    id="note"
                    rows={4}
                    maxLength={500}
                    className="mt-1.5"
                    value={note}
                    disabled={busy}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Explain your approach or what the price includes. Do not add private contact details."
                  />

                  <FieldError id="note-err" message={errors.note} />
                </div>

                <p className="flex gap-2 rounded-lg bg-primary-soft p-3 text-xs text-accent-foreground">
                  <Info className="h-4 w-4 shrink-0" aria-hidden />
                  One active offer per request. You cannot send a duplicate offer while this one is active.
                </p>

                <FieldError id="form-err" message={errors.form} />

                <div className="flex justify-between">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </Button>

                  <Button type="submit" disabled={busy}>
                    {busy ? "Sending…" : "Send Offer"}
                  </Button>
                </div>
              </form>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
