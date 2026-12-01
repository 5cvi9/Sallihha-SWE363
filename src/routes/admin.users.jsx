
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Search, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  PageHeader,
  StatusBadge,
  EmptyState,
  RatingLine,
  fmtDate,
} from "@/components/shared";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAdminUsers } from "@/hooks/useAdminData";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/admin/users")({
  head: () =>
    pageHead(
      "User Accounts",
      "Manage customer and freelancer accounts."
    ),
  component: Users,
});

function Users() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const {
    users,
    detail,
    categoryName,
    loading,
    error,
    detailLoading,
    detailError,
    busy,
    updateUserStatus,
    retry,
  } = useAdminUsers(selectedId);

  const list = users
    .filter((u) => u.role !== "admin")
    .filter(
      (u) =>
        (role === "all" || u.role === role) &&
        (status === "all" || u.status === status)
    )
    .filter(
      (u) =>
        !q ||
        `${u.name} ${u.email}`
          .toLowerCase()
          .includes(q.trim().toLowerCase())
    );

  const toggle = async () => {
    if (!confirm || busy) return;

    const user = confirm;

    const target =
      user.status === "Suspended"
        ? "Active"
        : "Suspended";

    setConfirm(null);

    try {
      await updateUserStatus({
        id: user.id,
        status: target,
      });

      toast.success(
        target === "Suspended"
          ? `${user.name} suspended`
          : `${user.name} reactivated`
      );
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
        Loading user accounts…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load user accounts"
        description={error.message}
        action={
          <Button onClick={retry}>Try again</Button>
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        title="User Accounts"
        description="Customers and freelance repair providers. Suspended accounts cannot log in."
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <div className="relative">
          <Search
            className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
            aria-hidden
          />

          <Input
            className="pl-9"
            placeholder="Search name or email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search users"
          />
        </div>

        <Select value={role} onValueChange={setRole}>
          <SelectTrigger aria-label="Role">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">
              All roles
            </SelectItem>

            <SelectItem value="customer">
              Customers
            </SelectItem>

            <SelectItem value="freelancer">
              Freelancers
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={status}
          onValueChange={setStatus}
        >
          <SelectTrigger aria-label="Status">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">
              All statuses
            </SelectItem>

            {[
              "Active",
              "Suspended",
              "Pending Activation",
            ].map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {list.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Role</th>

                <th className="hidden p-3 md:table-cell">
                  Joined
                </th>

                <th className="p-3">Status</th>

                <th className="p-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {list.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="p-3">
                    <span className="font-semibold">
                      {u.name}
                    </span>

                    <span className="block text-xs text-muted-foreground">
                      {u.email}
                    </span>
                  </td>

                  <td className="p-3 capitalize">
                    {u.role}
                  </td>

                  <td className="hidden p-3 md:table-cell">
                    {fmtDate(u.joinedAt)}
                  </td>

                  <td className="p-3">
                    <StatusBadge status={u.status} />
                  </td>

                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedId(u.id)}
                      >
                        Details
                      </Button>

                      {u.status === "Suspended" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => setConfirm(u)}
                        >
                          Reactivate
                        </Button>
                      ) : u.status === "Active" ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={busy}
                          onClick={() => setConfirm(u)}
                        >
                          Suspend
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={!!selectedId}
        onOpenChange={(open) =>
          !open && setSelectedId(null)
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {detail?.name || "User details"}
            </DialogTitle>
          </DialogHeader>

          {detailLoading ? (
            <p role="status" className="text-sm">
              Loading user details…
            </p>
          ) : detailError ? (
            <p role="alert" className="text-sm text-destructive">
              {detailError.message}
            </p>
          ) : detail ? (
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <dt className="text-muted-foreground">
                ID
              </dt>
              <dd className="col-span-2 break-all">
                {detail.id}
              </dd>

              <dt className="text-muted-foreground">
                Role
              </dt>
              <dd className="col-span-2 capitalize">
                {detail.role}
              </dd>

              <dt className="text-muted-foreground">
                Email
              </dt>
              <dd className="col-span-2 break-all">
                {detail.email}
              </dd>

              <dt className="text-muted-foreground">
                Phone
              </dt>
              <dd className="col-span-2">
                {detail.phone || "—"}
              </dd>

              <dt className="text-muted-foreground">
                Status
              </dt>
              <dd className="col-span-2">
                <StatusBadge status={detail.status} />
              </dd>

              <dt className="text-muted-foreground">
                Requests
              </dt>
              <dd className="col-span-2">
                {detail.requestCount}
              </dd>

              {detail.role === "freelancer" && (
                <>
                  <dt className="text-muted-foreground">
                    Specializations
                  </dt>

                  <dd className="col-span-2">
                    {(detail.categoryIds ?? []).length ? (
                      <span className="flex flex-wrap gap-1.5">
                        {detail.categoryIds.map((id) => (
                          <StatusBadge
                            key={id}
                            status={categoryName(id)}
                            tone="teal"
                          />
                        ))}
                      </span>
                    ) : (
                      "None selected"
                    )}
                  </dd>

                  <dt className="text-muted-foreground">
                    Rating
                  </dt>

                  <dd className="col-span-2">
                    <RatingLine
                      average={detail.averageRating}
                      count={detail.ratingCount}
                    />
                  </dd>
                </>
              )}
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(open) =>
          !open && setConfirm(null)
        }
        title={
          confirm?.status === "Suspended"
            ? `Reactivate ${confirm?.name}?`
            : `Suspend ${confirm?.name}?`
        }
        description={
          confirm?.status === "Suspended"
            ? "They will be able to log in again."
            : "They will be blocked from logging in. This action is logged."
        }
        confirmLabel={
          confirm?.status === "Suspended"
            ? "Reactivate"
            : "Suspend account"
        }
        destructive={confirm?.status !== "Suspended"}
        onConfirm={toggle}
      />
    </>
  );
}
