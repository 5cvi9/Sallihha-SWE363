
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Paperclip, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";

import {
  PageHeader,
  StatusBadge,
  EmptyState,
  FieldError,
  fmtDateTime,
} from "@/components/shared";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAdminReports } from "@/hooks/useAdminReports";
import { getApiAssetUrl } from "@/lib/api";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/reports")({
  head: () =>
    pageHead(
      "User Reports",
      "Moderation queue for reports submitted by customers and providers."
    ),
  component: Reports,
});

function Reports() {
  const {
    reports,
    userName,
    loading,
    error,
    busy,
    reviewReport,
    resolveReport,
    retry,
  } = useAdminReports();

  const [tab, setTab] = useState("unresolved");
  const [openId, setOpenId] = useState(null);
  const [action, setAction] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(false);

  const list = reports.filter(
    (r) =>
      tab === "all" ||
      (tab === "Resolved"
        ? r.status === "Resolved"
        : r.status !== "Resolved")
  );

  const report = reports.find(
    (r) => r.id === openId
  );

  const unresolvedCount = reports.filter(
    (r) => r.status !== "Resolved"
  ).length;

  const resolvedCount = reports.filter(
    (r) => r.status === "Resolved"
  ).length;

  const openReport = (id) => {
    setOpenId(id);
    setAction("");
    setNote("");
    setErr("");
    setConfirm(false);
  };

  const markReviewed = async () => {
    if (!report || busy) return;

    try {
      await reviewReport(report.id);
      toast.success("Report marked as reviewed");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const ask = () => {
    if (!action) {
      return setErr("Choose a moderation action.");
    }

    if (
      action !== "dismiss" &&
      note.trim().length < 5
    ) {
      return setErr(
        "Add a short note explaining the decision."
      );
    }

    if (note.trim().length > 1000) {
      return setErr(
        "Note must be 1000 characters or fewer."
      );
    }

    setErr("");
    setConfirm(true);
  };

  const apply = async () => {
    if (!report || busy) return;

    setConfirm(false);

    try {
      await resolveReport({
        id: report.id,
        action,
        note: note.trim(),
      });

      setErr("");
      setAction("");
      setNote("");

      toast.success("Report resolved successfully");
    } catch (error) {
      setErr(error.message);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
      >
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading reports…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load reports"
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
        title="User Reports"
        description="Review reports and take appropriate moderation actions."
      />

      <Tabs
        value={tab}
        onValueChange={setTab}
        className="mb-5"
      >
        <TabsList>
          <TabsTrigger value="unresolved">
            Unresolved ({unresolvedCount})
          </TabsTrigger>

          <TabsTrigger value="Resolved">
            Resolved ({resolvedCount})
          </TabsTrigger>

          <TabsTrigger value="all">
            All ({reports.length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {list.length === 0 ? (
        <EmptyState
          title="No reports found"
          description="Reports submitted by users will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">Report</th>
                <th className="p-3">Reporter</th>
                <th className="p-3">Target</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {list.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-3">
                    <p className="font-semibold">
                      {r.reason}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {fmtDateTime(r.createdAt)}
                    </p>

                    {!!r.evidence?.length && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Paperclip className="h-3 w-3" />
                        Evidence attached
                      </p>
                    )}
                  </td>

                  <td className="p-3">
                    {userName(r.reporterId)}
                  </td>

                  <td className="p-3 capitalize">
                    {r.targetType}
                  </td>

                  <td className="p-3">
                    <StatusBadge status={r.status} />
                  </td>

                  <td className="p-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openReport(r.id)}
                    >
                      View report
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Sheet
        open={!!openId}
        onOpenChange={(open) => {
          if (!open && !busy) setOpenId(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Report details</SheetTitle>
          </SheetHeader>

          {report && (
            <div className="mt-6 space-y-5 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-semibold">
                  {report.reason}
                </p>

                <StatusBadge status={report.status} />
              </div>

              <dl className="grid grid-cols-3 gap-3">
                <dt className="text-muted-foreground">
                  Reference
                </dt>

                <dd className="col-span-2 break-all">
                  {report.id}
                </dd>

                <dt className="text-muted-foreground">
                  Reporter
                </dt>

                <dd className="col-span-2">
                  {userName(report.reporterId)}
                </dd>

                <dt className="text-muted-foreground">
                  Target type
                </dt>

                <dd className="col-span-2 capitalize">
                  {report.targetType}
                </dd>

                <dt className="text-muted-foreground">
                  Target
                </dt>

                <dd className="col-span-2 break-all">
                  {report.targetType === "user"
                    ? userName(report.targetId)
                    : report.targetId}
                </dd>

                <dt className="text-muted-foreground">
                  Submitted
                </dt>

                <dd className="col-span-2">
                  {fmtDateTime(report.createdAt)}
                </dd>
              </dl>

              <div>
                <p className="mb-2 font-semibold">
                  Description
                </p>

                <p className="whitespace-pre-wrap rounded-lg bg-muted p-3">
                  {report.description}
                </p>
              </div>

              <div>
                <p className="mb-2 font-semibold">
                  Evidence
                </p>

                {report.evidence?.length ? (
                  <div className="space-y-2">
                    {report.evidence.map((path, i) => {
                      const url = getApiAssetUrl(path);

                      return url ? (
                        <a
                          key={path}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-lg border p-3 text-primary hover:bg-muted"
                        >
                          <Paperclip className="h-4 w-4" />
                          Download evidence {i + 1}
                        </a>
                      ) : (
                        <p key={path}>
                          Evidence unavailable
                        </p>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    No evidence attached.
                  </p>
                )}
              </div>

              {report.status === "Resolved" ? (
                <div className="space-y-3 rounded-lg border p-4">
                  <p className="font-semibold">
                    Final decision
                  </p>

                  <p>{report.decision}</p>

                  {report.decisionNote && (
                    <p className="text-muted-foreground">
                      {report.decisionNote}
                    </p>
                  )}

                  {report.decidedAt && (
                    <p className="text-xs text-muted-foreground">
                      {fmtDateTime(report.decidedAt)}
                    </p>
                  )}

                  <p className="text-xs text-muted-foreground">
                    This report is resolved and cannot be modified.
                  </p>
                </div>
              ) : (
                <>
                  {report.status === "Open" && (
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={busy}
                      onClick={markReviewed}
                    >
                      Mark as reviewed
                    </Button>
                  )}

                  <div className="space-y-4 border-t pt-4">
                    <p className="font-semibold">
                      Moderation action
                    </p>

                    <RadioGroup
                      value={action}
                      onValueChange={(value) => {
                        setAction(value);
                        setErr("");
                      }}
                      disabled={busy}
                    >
                      <Label className="flex items-center gap-3 rounded-lg border p-3">
                        <RadioGroupItem value="dismiss" />
                        Dismiss report
                      </Label>

                      {report.targetType !== "user" && (
                        <Label className="flex items-center gap-3 rounded-lg border p-3">
                          <RadioGroupItem value="remove-content" />
                          Remove / restrict content
                        </Label>
                      )}

                      <Label className="flex items-center gap-3 rounded-lg border p-3">
                        <RadioGroupItem value="suspend-account" />
                        Suspend account
                      </Label>
                    </RadioGroup>

                    <div>
                      <Label htmlFor="decision-note">
                        Decision note
                        {action && action !== "dismiss"
                          ? " *"
                          : " (optional)"}
                      </Label>

                      <Textarea
                        id="decision-note"
                        className="mt-2"
                        rows={4}
                        maxLength={1000}
                        value={note}
                        disabled={busy}
                        onChange={(e) =>
                          setNote(e.target.value)
                        }
                        placeholder="Explain the moderation decision."
                      />
                    </div>

                    <FieldError
                      id="moderation-error"
                      message={err}
                    />

                    <Button
                      className="w-full"
                      disabled={busy}
                      onClick={ask}
                    >
                      {busy
                        ? "Processing…"
                        : "Resolve report"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Resolve this report?"
        description="The selected moderation action will be applied. The final decision cannot be changed."
        confirmLabel="Resolve report"
        destructive={action !== "dismiss"}
        onConfirm={apply}
      />
    </>
  );
}
