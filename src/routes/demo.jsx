import { createFileRoute, Link } from "@tanstack/react-router";
import { FlaskConical } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/shared";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      {
        title: "Evaluator demo accounts — Sallihha",
      },
      {
        name: "description",
        content:
          "Testing information for the Sallihha application.",
      },
      {
        name: "robots",
        content: "noindex",
      },
    ],
  }),
  component: DemoPage,
});

const accounts = [
  {
    role: "Customer",
    email: "customer@sallihha.sa",
    note: "Post repair requests and manage offers.",
  },
  {
    role: "Freelancer",
    email: "freelancer@sallihha.sa",
    note: "Submit offers and manage assigned repairs.",
  },
  {
    role: "Admin",
    email: "admin@sallihha.sa",
    note: "Manage users, categories and reports.",
  },
];

function DemoPage() {
  return (
    <div className="min-h-screen bg-background px-5 py-8">
      <div className="mx-auto max-w-3xl">
        <Link to="/">
          <Wordmark />
        </Link>

        <div className="mt-8 rounded-xl border border-warning/30 bg-warning-soft p-4 text-sm text-warning">
          <p className="flex items-center gap-2 font-semibold">
            <FlaskConical
              className="h-4 w-4"
              aria-hidden
            />
            Evaluator testing information
          </p>

          <p className="mt-1">
            Authentication is handled by the Sallihha
            backend. Demo accounts must be seeded in
            the development database before use.
          </p>
        </div>

        <h1 className="mt-6 text-2xl font-bold">
          Demo accounts
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Use the normal login page with the configured
          test account credentials.
        </p>

        <div className="mt-5 overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">Role</th>
                <th className="p-3">Email</th>
                <th className="hidden p-3 sm:table-cell">
                  Notes
                </th>
              </tr>
            </thead>

            <tbody>
              {accounts.map((account) => (
                <tr
                  key={account.email}
                  className="border-t"
                >
                  <td className="p-3 font-semibold">
                    {account.role}
                  </td>

                  <td className="p-3">
                    <code>{account.email}</code>
                  </td>

                  <td className="hidden p-3 text-muted-foreground sm:table-cell">
                    {account.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Passwords are configured on the server and
          are not included in the frontend source code.
        </p>

        <Button asChild className="mt-6">
          <Link to="/login">
            Go to login
          </Link>
        </Button>
      </div>
    </div>
  );
}
