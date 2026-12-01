
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  PageHeader,
  Panel,
  StatusBadge,
  FieldError,
  DeviceIcon,
  EmptyState,
} from "@/components/shared";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAdminCategories } from "@/hooks/useAdminCategories";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/categories")({
  head: () =>
    pageHead(
      "Repair Categories",
      "Add, rename, deactivate or remove repair categories."
    ),

  component: Categories,
});

function Categories() {
  const {
    categories,
    loading,
    error,
    busy,
    createCategory,
    updateCategory,
    removeCategory,
    retry,
  } = useAdminCategories();

  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(null);
  const [remove, setRemove] = useState(null);

  const add = async (e) => {
    e.preventDefault();

    if (busy) return;

    const value = name.trim();

    if (!value) {
      setErr("Enter a category name.");
      return;
    }

    setErr("");

    try {
      await createCategory(value);

      setName("");

      toast.success("Category added");
    } catch (error) {
      setErr(error.message);
    }
  };

  const saveEdit = async () => {
    if (!editing || busy) return;

    const value = editing.name.trim();

    if (!value) {
      setEditing({
        ...editing,
        err: "Enter a category name.",
      });

      return;
    }

    try {
      await updateCategory({
        id: editing.id,
        input: {
          name: value,
        },
      });

      setEditing(null);

      toast.success("Category renamed");
    } catch (error) {
      setEditing({
        ...editing,
        err: error.message,
      });
    }
  };

  const toggleActive = async (category) => {
    if (busy) return;

    try {
      await updateCategory({
        id: category.id,

        input: {
          active: !category.active,
        },
      });

      toast.success(
        category.active
          ? "Category deactivated"
          : "Category activated"
      );
    } catch (error) {
      toast.error(error.message);
    }
  };

  const confirmRemove = async () => {
    if (!remove || busy) return;

    const category = remove;

    setRemove(null);

    try {
      await removeCategory(category.id);

      toast.success("Category removed");
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
      >
        <Loader2 className="h-5 w-5 animate-spin" />

        Loading repair categories…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load repair categories"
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
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Repair Categories"
        description="Manage categories available in customer request and provider profile forms."
      />

      <Panel className="mb-6" title="Add a category">
        <form
          onSubmit={add}
          className="flex flex-col gap-2 sm:flex-row"
          noValidate
        >
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setErr("");
            }}
            placeholder="e.g. Cameras"
            aria-label="New category name"
            aria-invalid={!!err}
            disabled={busy}
          />

          <Button
            type="submit"
            disabled={busy}
          >
            {busy ? "Please wait…" : "Add category"}
          </Button>
        </form>

        <FieldError
          id="add-err"
          message={err}
        />
      </Panel>

      {categories.length === 0 ? (
        <EmptyState
          title="No repair categories"
          description="Add a category to get started."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">
                  Category
                </th>

                <th className="hidden p-3 sm:table-cell">
                  Usage
                </th>

                <th className="p-3">
                  Status
                </th>

                <th className="p-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {categories.map((c) => {
                const usage = c.usage;

                const isEditing =
                  editing?.id === c.id;

                const cannotRemove =
                  !usage ||
                  usage.anyRequests > 0;

                return (
                  <tr
                    key={c.id}
                    className="border-t align-top"
                  >
                    <td className="p-3">
                      {isEditing ? (
                        <div>
                          <Input
                            value={editing.name}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                name: e.target.value,
                                err: "",
                              })
                            }
                            aria-label="Category name"
                            aria-invalid={!!editing.err}
                            disabled={busy}
                            autoFocus
                          />

                          <FieldError
                            id="ed-err"
                            message={editing.err}
                          />
                        </div>
                      ) : (
                        <span className="flex items-center gap-2 font-semibold">
                          <DeviceIcon
                            category={c.name}
                            className="h-4 w-4 text-primary"
                          />

                          {c.name}
                        </span>
                      )}
                    </td>

                    <td className="hidden p-3 text-xs text-muted-foreground sm:table-cell">
                      {usage ? (
                        <>
                          {usage.activeRequests} active requests
                          {" · "}
                          {usage.providers} providers
                        </>
                      ) : (
                        "Usage unavailable"
                      )}
                    </td>

                    <td className="p-3">
                      <StatusBadge
                        status={
                          c.active
                            ? "Active"
                            : "Inactive"
                        }
                        tone={
                          c.active
                            ? "success"
                            : "muted"
                        }
                      />
                    </td>

                    <td className="p-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {isEditing ? (
                          <>
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={saveEdit}
                            >
                              Save
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() =>
                                setEditing(null)
                              }
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() =>
                                setEditing({
                                  id: c.id,
                                  name: c.name,
                                  err: "",
                                })
                              }
                            >
                              Edit
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() =>
                                toggleActive(c)
                              }
                            >
                              {c.active
                                ? "Deactivate"
                                : "Activate"}
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              disabled={
                                busy || cannotRemove
                              }
                              title={
                                cannotRemove
                                  ? "Category cannot be removed while used by requests or usage is unavailable."
                                  : undefined
                              }
                              onClick={() =>
                                setRemove(c)
                              }
                            >
                              Remove
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-2 text-xs text-muted-foreground">
        Categories used by repair requests cannot be
        removed. Deactivate them instead. A category
        cannot be removed if it is a freelancer's
        only specialization.
      </p>

      <ConfirmDialog
        open={!!remove}
        onOpenChange={(open) => {
          if (!open) setRemove(null);
        }}
        title={`Remove “${remove?.name}”?`}
        description="If removal is allowed, this category will also be removed from provider profiles."
        confirmLabel="Remove"
        destructive
        onConfirm={confirmRemove}
      />
    </div>
  );
}
