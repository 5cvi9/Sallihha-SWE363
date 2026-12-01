
import { useState, useId } from "react";
import { Flag, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAuth } from "@/context/AuthContext";
import { reportApi } from "@/lib/sallihhaApi";
import { FieldError } from "./shared";

const REPORT_REASONS = [
  "Inappropriate behavior",
  "Misleading or fake content",
  "Suspected fraud or scam",
  "Spam",
  "Harassment",
  "Other",
];

const MAX_EVIDENCE = 5 * 1024 * 1024;

const EVIDENCE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export function ReportButton(props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline"
        size={props.size ?? "sm"}
        disabled={!props.targetId}
        onClick={() => setOpen(true)}
      >
        <Flag className="h-4 w-4" aria-hidden />
        Report
      </Button>

      {open && (
        <ReportDialog
          {...props}
          open={open}
          onOpenChange={setOpen}
        />
      )}
    </>
  );
}

function ReportDialog({
  open,
  onOpenChange,
  targetType,
  targetId,
  targetLabel,
}) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const fieldId = useId();

  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const onFile = (file) => {
    setErrors((previous) => ({
      ...previous,
      evidence: "",
    }));

    setEvidence(null);

    if (!file) return;

    if (!EVIDENCE_TYPES.includes(file.type)) {
      setErrors((previous) => ({
        ...previous,
        evidence:
          "Evidence must be JPG, PNG, WEBP or PDF.",
      }));

      return;
    }

    if (file.size > MAX_EVIDENCE) {
      setErrors((previous) => ({
        ...previous,
        evidence:
          "Evidence must be 5 MB or smaller.",
      }));

      return;
    }

    setEvidence(file);
  };

  const submit = async () => {
    if (!currentUser || busy) return;

    const errs = {};

    if (!REPORT_REASONS.includes(reason)) {
      errs.reason = "Choose a reason for the report.";
    }

    const text = description.trim();

    if (text.length < 10) {
      errs.description =
        "Describe the issue in at least 10 characters.";
    } else if (text.length > 1000) {
      errs.description =
        "Description must be 1000 characters or fewer.";
    }

    if (!targetId) {
      errs.form = "Invalid report target.";
    }

    if (errors.evidence) {
      errs.evidence = errors.evidence;
    }

    setErrors(errs);

    if (Object.keys(errs).length) return;

    const formData = new FormData();

    formData.append("targetType", targetType);
    formData.append("targetId", targetId);
    formData.append("reason", reason);
    formData.append("description", text);

    if (evidence) {
      formData.append("evidence", evidence);
    }

    setBusy(true);

    try {
      const response = await reportApi.submit(formData);

      const report = response.data.report;

      await Promise.allSettled([
        queryClient.invalidateQueries({
          queryKey: ["admin"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["reports"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["notifications"],
        }),
      ]);

      toast.success("Report submitted successfully", {
        description: `Reference: ${report.id}. Our admin team will review it.`,
      });

      setReason("");
      setDescription("");
      setEvidence(null);
      setErrors({});

      onOpenChange(false);
    } catch (error) {
      setErrors({
        ...(error.fields ?? {}),
        form: error.message,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!busy) onOpenChange(value);
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Submit a report
          </DialogTitle>

          <DialogDescription>
            Reporting: {targetLabel}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor={`${fieldId}-reason`}>
              Reason *
            </Label>

            <Select
              value={reason}
              disabled={busy}
              onValueChange={setReason}
            >
              <SelectTrigger
                id={`${fieldId}-reason`}
                className="mt-1.5"
                aria-invalid={!!errors.reason}
              >
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>

              <SelectContent>
                {REPORT_REASONS.map((item) => (
                  <SelectItem
                    key={item}
                    value={item}
                  >
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <FieldError
              id={`${fieldId}-reason-error`}
              message={errors.reason}
            />
          </div>

          <div>
            <div className="flex justify-between">
              <Label htmlFor={`${fieldId}-description`}>
                Description *
              </Label>

              <span className="text-xs text-muted-foreground">
                {description.length}/1000
              </span>
            </div>

            <Textarea
              id={`${fieldId}-description`}
              className="mt-1.5"
              rows={4}
              maxLength={1000}
              value={description}
              disabled={busy}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              placeholder="Explain what happened so the admin can review it."
              aria-invalid={!!errors.description}
            />

            <FieldError
              id={`${fieldId}-description-error`}
              message={errors.description}
            />
          </div>

          <div>
            <Label htmlFor={`${fieldId}-evidence`}>
              Evidence (optional)
            </Label>

            <label
              htmlFor={`${fieldId}-evidence`}
              className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground hover:bg-muted"
            >
              <Paperclip className="h-4 w-4 shrink-0" />

              <span className="break-all">
                {evidence?.name ??
                  "Attach a screenshot or PDF (max 5 MB)"}
              </span>
            </label>

            <input
              id={`${fieldId}-evidence`}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            {(evidence || errors.evidence) && (
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                className="mt-2"
                onClick={() => {
                  setEvidence(null);

                  setErrors((previous) => ({
                    ...previous,
                    evidence: "",
                  }));
                }}
              >
                Remove attachment
              </Button>
            )}

            <FieldError
              id={`${fieldId}-evidence-error`}
              message={errors.evidence}
            />
          </div>

          <FieldError
            id={`${fieldId}-form-error`}
            message={errors.form}
          />
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>

          <Button
            onClick={submit}
            disabled={busy}
          >
            {busy
              ? "Submitting…"
              : "Submit report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
