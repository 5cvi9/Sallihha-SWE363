import { ReportButton } from "@/components/ReportDialog";

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import {
  PageHeader,
  Panel,
  StatusBadge,
  EmptyState,
  PhotoStrip,
  FieldError,
  sar,
} from "@/components/shared";

import { BackLink } from "@/components/layout/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import {
  StageStepper,
  HistoryTimeline,
} from "@/components/ProgressTracker";

import { useFreelancerData } from "@/hooks/useFreelancerData";
import { freelancerApi } from "@/lib/sallihhaApi";
import { getApiAssetUrl } from "@/lib/api";
import { pageHead } from "@/lib/head";

const STAGES = [
  "Diagnosis Confirmed",
  "In Repair",
  "Ready for Pickup",
];

export const Route = createFileRoute("/freelancer/repairs/$id")({
  head: ({ params }) =>
    pageHead(
      `Manage repair ${params.id}`,
      "Update repair progress and record the outcome."
    ),
  component: ManageRepair,
});

function ManageRepair() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();

  const {
    currentUser,
    offers,
    categoryName,
    loading,
    error,
    retry,
  } = useFreelancerData();

  const [note, setNote] = useState("");
  const [confirmStage, setConfirmStage] = useState(false);
  const [kind, setKind] = useState("");
  const [outErr, setOutErr] = useState("");
  const [stageError, setStageError] = useState("");
  const [confirmOutcome, setConfirmOutcome] = useState(false);
  const [busy, setBusy] = useState(false);

  const repairKey = [
    "freelancer",
    currentUser?.id,
    "repair",
    id,
  ];

  const repairQuery = useQuery({
    queryKey: repairKey,

    queryFn: async () => {
      const response = await freelancerApi.getRepair(id);
      return response.data.repair;
    },

    enabled: !!id && currentUser?.role === "freelancer",
    staleTime: 0,
    retry: false,
  });

  const req = repairQuery.data;

  const currentIndex = STAGES.indexOf(req?.stage);

  const next =
    req?.status === "In Progress" && currentIndex >= 0
      ? STAGES[currentIndex + 1] ?? null
      : null;

  const refreshRepair = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["freelancer"],
    });

    await queryClient.invalidateQueries({
      queryKey: ["customer"],
    });

    await queryClient.invalidateQueries({
      queryKey: ["notifications"],
    });

    await repairQuery.refetch();
  };

  const doStage = async () => {
    if (!next || busy) return;

    setBusy(true);
    setConfirmStage(false);
    setStageError("");

    try {
      await freelancerApi.updateStage(id, {
        stage: next,
        note: note.trim(),
      });

      setNote("");

      await refreshRepair();

      toast.success(`Progress updated to "${next}"`, {
        description: "The customer's tracking page now shows this update.",
      });
    } catch (err) {
      setStageError(err.fields?.note || err.message);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const askOutcome = () => {
    if (busy || req?.status !== "In Progress") return;

    if (!kind) {
      setOutErr("Choose an outcome.");
      return;
    }

    if (kind === "completed" && req.stage !== "Ready for Pickup") {
      setOutErr('Move the repair to "Ready for Pickup" first.');
      return;
    }

    setOutErr("");
    setConfirmOutcome(true);
  };

  const doOutcome = async () => {
    if (busy || !kind) return;

    setBusy(true);
    setConfirmOutcome(false);
    setOutErr("");

    try {
      if (kind === "completed") {
        await freelancerApi.completeRepair(id);

        toast.success("Outcome recorded", {
          description: "The request is closed and moved to repair history.",
        });
      } else {
        await freelancerApi.markUnrepairable(id);

        toast.success("Marked as unrepairable", {
          description: "The customer has been asked to choose a final outcome.",
        });
      }

      setKind("");

      await refreshRepair();
    } catch (err) {
      setOutErr(err.message);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading || (currentUser && repairQuery.isPending)) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading repair…
      </div>
    );
  }

  if (!currentUser) return null;

  if (error || repairQuery.error) {
    const failure = error || repairQuery.error;

    return (
      <>
        <BackLink to="/freelancer/repairs">
          My Accepted Repairs
        </BackLink>

        <EmptyState
          title={
            failure.status === 404
              ? "Repair not found"
              : "Unable to load repair"
          }
          description={failure.message}
          action={
            <Button
              onClick={() => {
                retry();
                repairQuery.refetch();
              }}
            >
              Try again
            </Button>
          }
        />
      </>
    );
  }

  if (!req) {
    return (
      <>
        <BackLink to="/freelancer/repairs">
          My Accepted Repairs
        </BackLink>

        <EmptyState
          title="Repair not found"
          description="This repair is unavailable."
        />
      </>
    );
  }

  const cat = categoryName(req.categoryId);

  const offer = offers.find(
    (o) => o.id === req.acceptedOfferId
  );

  const customer = req.customerContact;

  const photos = (req.photos ?? [])
    .map(getApiAssetUrl)
    .filter(Boolean);

  return (
    <>
      <BackLink to="/freelancer/repairs">
        My Accepted Repairs
      </BackLink>

      <PageHeader
        eyebrow={`${cat} · ${req.id}`}
        title={req.title}
        actions={
          <>
            <StatusBadge status={req.status} />

            {req.outcome && (
              <StatusBadge status={req.outcome} />
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Repair progress">
            <StageStepper request={req} />

            {req.status === "In Progress" && (
              <div className="mt-6 border-t pt-5">
                {next ? (
                  <>
                    <p className="text-sm">
                      Next stage: <strong>{next}</strong>
                    </p>

                    <Label htmlFor="stage-note" className="mt-3 block">
                      Update note (optional)
                    </Label>

                    <Textarea
                      id="stage-note"
                      rows={2}
                      maxLength={500}
                      className="mt-1.5"
                      value={note}
                      disabled={busy}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Replacement part installed."
                    />

                    <FieldError
                      id="stage-err"
                      message={stageError}
                    />

                    <Button
                      className="mt-3"
                      disabled={busy}
                      onClick={() => setConfirmStage(true)}
                    >
                      {busy ? "Updating…" : `Mark as "${next}"`}
                    </Button>

                    <p className="mt-2 text-xs text-muted-foreground">
                      Stages follow a fixed sequence and cannot be skipped or reversed.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {req.stage === "Ready for Pickup"
                      ? "All stages complete. Record the final outcome below."
                      : "The current repair stage is unavailable."}
                  </p>
                )}
              </div>
            )}
          </Panel>

          {req.status === "In Progress" ? (
            <Panel title="Record repair outcome">
              <RadioGroup
                value={kind}
                disabled={busy}
                onValueChange={(v) => {
                  setKind(v);
                  setOutErr("");
                }}
                className="gap-3"
              >
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3">
                  <RadioGroupItem value="completed" />

                  <span>
                    <span className="block font-semibold">
                      Repair Completed
                    </span>

                    <span className="text-xs text-muted-foreground">
                      Requires “Ready for Pickup”
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3">
                  <RadioGroupItem value="unrepairable" />

                  <span>
                    <span className="block font-semibold">
                      Unrepairable
                    </span>

                    <span className="text-xs text-muted-foreground">
                      The customer chooses what happens to their device
                    </span>
                  </span>
                </label>
              </RadioGroup>

              <FieldError
                id="out-err"
                message={outErr}
              />

              <Button
                className="mt-4"
                disabled={busy}
                onClick={askOutcome}
              >
                {busy ? "Saving…" : "Record outcome"}
              </Button>
            </Panel>
          ) : req.status === "Awaiting Customer Decision" ? (
            <Panel title="Awaiting the customer's decision">
              <StatusBadge status="Awaiting Customer Decision" />

              <p className="mt-3 text-sm text-muted-foreground">
                You marked this device as unrepairable.
                The customer now chooses whether to return,
                donate, reuse for parts, or recycle the device.
                You cannot record another outcome on their behalf.
              </p>
            </Panel>
          ) : (
            <Panel title="Final outcome">
              {req.outcome && (
                <StatusBadge status={req.outcome} />
              )}

              <p className="mt-2 text-sm text-muted-foreground">
                {req.outcome === "Completed"
                  ? "The outcome is recorded and cannot be changed."
                  : "The customer chose this outcome. It cannot be changed."}
              </p>
            </Panel>
          )}

          <Panel title="Status history">
            <HistoryTimeline
              request={{
                ...req,
                history: req.history ?? [],
              }}
            />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Customer">
            <p className="font-semibold">
              {customer?.name || "Assigned customer"}
            </p>

            {customer?.phone && (
              <p className="text-sm text-muted-foreground">
                {customer.phone}
              </p>
            )}

            {!customer?.phone && (
              <p className="text-sm text-muted-foreground">
                Contact details are currently unavailable.
              </p>
            )}

            {offer && (
              <p className="mt-2 text-sm">
                Agreed price: <strong>{sar(offer.price)}</strong>
              </p>
            )}

            <div className="mt-3"><ReportButton targetType="user" targetId={req.customerId} targetLabel="Customer" /></div>
          </Panel>

          <Panel title="Device">
            <PhotoStrip photos={photos} category={cat} />

            {req.deviceModel && (
              <p className="mt-3 text-sm font-semibold">
                {req.deviceModel}
              </p>
            )}

            <p className="mt-2 text-sm text-muted-foreground">
              {req.description}
            </p>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmStage}
        onOpenChange={setConfirmStage}
        title={`Move to "${next}"?`}
        description="This update is shown to the customer and cannot be undone."
        confirmLabel="Update progress"
        onConfirm={doStage}
      />

      <ConfirmDialog
        open={confirmOutcome}
        onOpenChange={setConfirmOutcome}
        title={
          kind === "completed"
            ? "Record outcome: Completed?"
            : "Mark this device as unrepairable?"
        }
        description={
          kind === "completed"
            ? "The request will be closed and moved to repair history."
            : "The customer will be asked to choose what happens to their device. You cannot record another outcome."
        }
        confirmLabel={
          kind === "completed"
            ? "Confirm and close"
            : "Mark unrepairable"
        }
        onConfirm={doOutcome}
      />
    </>
  );
}
