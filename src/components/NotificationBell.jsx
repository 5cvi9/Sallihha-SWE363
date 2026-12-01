
import { useState } from "react";

import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { useNotifications } from "@/hooks/useNotifications";

const TITLES = {
  NEW_OFFER: "New repair offer",
  OFFER_ACCEPTED: "Offer accepted",
  OFFER_REJECTED: "Offer rejected",
  PROGRESS_UPDATED: "Repair progress updated",
  REPAIR_COMPLETED: "Repair completed",
  REPAIR_UNREPAIRABLE: "Device unrepairable",
  OUTCOME_RECORDED: "Outcome recorded",
  REPORT_RESOLVED: "Report resolved",
  ACCOUNT_STATUS_CHANGED: "Account status changed",
};

function formatDate(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState("");

  const {
    notifications,
    unreadCount,
    loading,
    error,
    busy,
    markRead,
    markAllRead,
    retry,
  } = useNotifications();

  const handleRead = async (notification) => {
    if (notification.read || busy) return;

    setActionError("");

    try {
      await markRead(notification.id ?? notification._id);
    } catch (err) {
      setActionError(
        err.message || "Unable to update notification."
      );
    }
  };

  const handleReadAll = async () => {
    setActionError("");

    try {
      await markAllRead();
    } catch (err) {
      setActionError(
        err.message || "Unable to update notifications."
      );
    }
  };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setActionError("");

        if (value) {
          retry();
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="relative shrink-0 rounded-lg p-2.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`Notifications, ${unreadCount} unread`}
        >
          <Bell
            className="h-5 w-5"
            aria-hidden
          />

          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {unreadCount > 99
                ? "99+"
                : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-[min(380px,calc(100vw-24px))] p-0"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div>
            <h2 className="font-semibold">
              Notifications
            </h2>

            <p className="text-xs text-muted-foreground">
              {unreadCount} unread
            </p>
          </div>

          <Button
            variant="ghost"
            size="sm"
            disabled={busy || unreadCount === 0}
            onClick={handleReadAll}
            className="text-xs"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        </div>

        <DropdownMenuSeparator />

        {actionError && (
          <p
            role="alert"
            className="px-4 py-2 text-xs text-destructive"
          >
            {actionError}
          </p>
        )}

        <div className="max-h-[420px] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading notifications…
            </div>
          ) : error ? (
            <div className="space-y-3 px-4 py-6 text-center">
              <AlertCircle className="mx-auto h-6 w-6 text-destructive" />

              <p className="text-sm text-muted-foreground">
                Unable to load notifications.
              </p>

              <Button
                size="sm"
                variant="outline"
                onClick={() => retry()}
              >
                Try again
              </Button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Bell className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />

              <p className="text-sm font-semibold">
                No notifications yet
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                Your updates will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y">
              {notifications.map((notification) => (
                <li
                  key={notification.id ?? notification._id}
                  className={`flex items-start gap-3 px-4 py-3 ${
                    notification.read
                      ? ""
                      : "bg-primary/5"
                  }`}
                >
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bell className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {TITLES[notification.type] ??
                        "Notification"}
                    </p>

                    <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                      {notification.message}
                    </p>

                    <p className="mt-2 text-[10px] text-muted-foreground">
                      {formatDate(notification.createdAt)}
                    </p>
                  </div>

                  {!notification.read && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleRead(notification)
                      }
                      title="Mark as read"
                      aria-label="Mark notification as read"
                      className="rounded-md p-1.5 text-primary hover:bg-muted disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
