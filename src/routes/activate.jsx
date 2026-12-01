import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import { useState } from "react";
import {
  Mail,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { authApi } from "@/lib/authApi";
import { ApiError } from "@/lib/api";

export const Route = createFileRoute("/activate")({
  validateSearch: (search) => ({
    email:
      typeof search.email === "string"
        ? search.email
        : "",

    token:
      typeof search.token === "string"
        ? search.token
        : "",
  }),

  head: () => ({
    meta: [
      { title: "Activate your account — Sallihha" },
      {
        name: "description",
        content:
          "Confirm your email to activate your Sallihha account.",
      },
      {
        property: "og:title",
        content: "Activate your account — Sallihha",
      },
      {
        property: "og:description",
        content:
          "Activate your Sallihha account to start using the platform.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
      {
        name: "robots",
        content: "noindex",
      },
      {
        name: "referrer",
        content: "no-referrer",
      },
    ],
  }),

  component: ActivatePage,
});

function ActivatePage() {
  const { email, token } = Route.useSearch();
  const navigate = useNavigate();

  const [phase, setPhase] = useState(
    token ? "confirm" : "inbox"
  );

  const [resendEmail, setResendEmail] = useState(email);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const doActivate = async () => {
    if (busy || !token) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await authApi.activate(token);

      setPhase("success");

      await navigate({
        to: "/activate",
        search: {
          email: "",
          token: "",
        },
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to activate your account. Please try again."
      );

      setPhase("error");
    } finally {
      setBusy(false);
    }
  };

  const resend = async (event) => {
    event.preventDefault();

    if (busy) return;

    setError("");
    setMessage("");

    const normalizedEmail =
      resendEmail.trim().toLowerCase();

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(
        normalizedEmail
      ) ||
      normalizedEmail.length > 254
    ) {
      setError("Enter a valid email address.");
      return;
    }

    setBusy(true);

    try {
      const response =
        await authApi.resendActivation(normalizedEmail);

      setMessage(
        response.message ||
        "If an eligible account exists, an activation email will be sent."
      );

      setPhase("inbox");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to request an activation email."
      );
    } finally {
      setBusy(false);
    }
  };

  if (phase === "success") {
    return (
      <AuthLayout back={{ to: "/login" }}>
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-success-soft text-success">
            <CheckCircle2
              className="h-6 w-6"
              aria-hidden
            />
          </span>

          <h1 className="mt-4 text-2xl font-bold">
            Your account is active
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            You're ready to sign in and start using
            Sallihha.
          </p>

          <Button
            className="mt-6 w-full"
            onClick={() =>
              navigate({
                to: "/login",
                replace: true,
              })
            }
          >
            Continue to login
          </Button>
        </div>
      </AuthLayout>
    );
  }

  if (phase === "confirm") {
    return (
      <AuthLayout back={{ to: "/login" }}>
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Mail className="h-6 w-6" aria-hidden />
          </span>

          <h1 className="mt-4 text-2xl font-bold">
            Activate your account
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Confirm your email address to activate
            your Sallihha account.
          </p>

          <Button
            className="mt-6 w-full"
            onClick={doActivate}
            disabled={busy}
          >
            {busy
              ? "Activating account…"
              : "Activate account"}
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout back={{ to: "/login" }}>
      <div className="text-center">
        <span
          className={
            phase === "error"
              ? "mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-destructive"
              : "mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary"
          }
        >
          {phase === "error" ? (
            <AlertCircle
              className="h-6 w-6"
              aria-hidden
            />
          ) : (
            <Mail className="h-6 w-6" aria-hidden />
          )}
        </span>

        <h1 className="mt-4 text-2xl font-bold">
          {phase === "error"
            ? "Activation failed"
            : "Check your inbox"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Open your activation email and select
          Activate account. If you did not receive
          an email or your link expired, request
          a new one below.
        </p>
      </div>

      <form
        onSubmit={resend}
        className="mt-6 space-y-4"
        noValidate
      >
        <div>
          <Label htmlFor="activation-email">
            Email address
          </Label>

          <Input
            id="activation-email"
            type="email"
            autoComplete="email"
            value={resendEmail}
            onChange={(event) =>
              setResendEmail(event.target.value)
            }
            placeholder="you@example.com"
            className="mt-1.5"
            disabled={busy}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-danger-soft p-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="rounded-lg bg-success-soft p-3 text-sm text-success"
          >
            {message}
          </div>
        )}

        <Button
          type="submit"
          variant="outline"
          className="w-full"
          disabled={busy}
        >
          {busy
            ? "Requesting activation link…"
            : "Resend activation link"}
        </Button>

        <Button
          asChild
          variant="ghost"
          className="w-full"
        >
          <Link to="/login">Back to login</Link>
        </Button>
      </form>
    </AuthLayout>
  );
}
