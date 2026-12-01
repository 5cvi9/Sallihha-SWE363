import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import { useEffect, useState } from "react";
import {
  User,
  Wrench,
  Check,
  Eye,
  EyeOff,
} from "lucide-react";

import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/shared";

import { authApi } from "@/lib/authApi";
import { api, getFormErrors } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign Up — Sallihha" },
      {
        name: "description",
        content:
          "Create a Sallihha customer or freelance repair provider account.",
      },
      {
        property: "og:title",
        content: "Sign Up — Sallihha",
      },
      {
        property: "og:description",
        content:
          "Join Sallihha as a customer or a freelance repair provider.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
    ],
  }),

  component: SignupPage,
});

function SignupPage() {
  const [step, setStep] = useState("type");
  const [type, setType] = useState(null);
  const [typeError, setTypeError] = useState("");

  if (step === "type") {
    return (
      <AuthLayout
        back={{
          to: "/login",
          label: "Back to login",
        }}
      >
        <h1 className="text-2xl font-bold">
          How will you use Sallihha?
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Choose an account type to continue.
        </p>

        <div
          role="radiogroup"
          aria-label="Account type"
          className="mt-6 space-y-3"
        >
          {[
            {
              v: "customer",
              icon: User,
              title: "Customer",
              text:
                "Post repair requests, compare offers and track repairs.",
            },
            {
              v: "freelancer",
              icon: Wrench,
              title: "Freelance repair provider",
              text:
                "Offer repair services and manage accepted repairs.",
            },
          ].map((option) => (
            <button
              key={option.v}
              type="button"
              role="radio"
              aria-checked={type === option.v}
              onClick={() => {
                setType(option.v);
                setTypeError("");
              }}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors",
                type === option.v
                  ? "border-primary bg-primary-soft"
                  : "hover:bg-muted"
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-primary shadow-sm">
                <option.icon
                  className="h-5 w-5"
                  aria-hidden
                />
              </span>

              <span className="flex-1">
                <span className="block font-semibold">
                  {option.title}
                </span>

                <span className="block text-sm text-muted-foreground">
                  {option.text}
                </span>
              </span>

              {type === option.v && (
                <Check
                  className="h-5 w-5 text-primary"
                  aria-hidden
                />
              )}
            </button>
          ))}
        </div>

        <FieldError
          id="type-err"
          message={typeError}
        />

        <Button
          className="mt-6 w-full"
          onClick={() =>
            type
              ? setStep("form")
              : setTypeError(
                "Select an account type to continue."
              )
          }
        >
          Continue as{" "}
          {type === "freelancer"
            ? "repair provider"
            : type === "customer"
              ? "customer"
              : "…"}
        </Button>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Admin accounts are created internally and
          cannot be registered here.
        </p>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary hover:underline"
          >
            Login
          </Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <RegistrationForm
      type={type}
      onBack={() => setStep("type")}
    />
  );
}

function RegistrationForm({ type, onBack }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [cats, setCats] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] =
    useState(type === "freelancer");

  const [categoriesError, setCategoriesError] =
    useState("");

  const [retry, setRetry] = useState(0);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const [show, setShow] = useState({
    password: false,
    confirmPassword: false,
  });

  useEffect(() => {
    if (type !== "freelancer") return;

    const controller = new AbortController();

    setCategoriesLoading(true);
    setCategoriesError("");

    api
      .get("/categories", {
        signal: controller.signal,
      })
      .then((response) => {
        if (controller.signal.aborted) return;

        setCategories(
          response.data.categories.filter(
            (category) => category.active
          )
        );
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        setCategoriesError(
          error.message ||
          "Unable to load repair categories."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false);
        }
      });

    return () => controller.abort();
  }, [type, retry]);

  const set = (key) => (event) => {
    const value = event.target.value;

    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: "",
      form: "",
    }));
  };

  const submit = async (event) => {
    event.preventDefault();

    if (busy) return;

    const input = {
      role: type,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      password: form.password,
      confirmPassword: form.confirmPassword,
      categoryIds:
        type === "freelancer" ? cats : [],
    };

    const validationErrors = {};

    if (!input.name) {
      validationErrors.name =
        "Full name is required.";
    }

    if (!input.email) {
      validationErrors.email =
        "Email is required.";
    }

    if (!input.phone) {
      validationErrors.phone =
        "Phone number is required.";
    }

    if (!input.password) {
      validationErrors.password =
        "Password is required.";
    }

    if (
      input.password !== input.confirmPassword
    ) {
      validationErrors.confirmPassword =
        "Passwords do not match.";
    }

    if (
      type === "freelancer" &&
      cats.length === 0
    ) {
      validationErrors.categoryIds =
        "Select at least one repair category.";
    }

    setErrors(validationErrors);

    if (
      Object.keys(validationErrors).length > 0
    ) {
      return;
    }

    setBusy(true);

    try {
      await authApi.register(input);

      await navigate({
        to: "/activate",
        search: {
          email: input.email,
          token: "",
        },
      });
    } catch (error) {
      setErrors(getFormErrors(error));
    } finally {
      setBusy(false);
    }
  };

  const field = (key, label, props = {}) => (
    <div>
      <Label htmlFor={key}>{label} *</Label>

      <Input
        id={key}
        className="mt-1.5"
        value={form[key]}
        onChange={set(key)}
        disabled={busy}
        aria-invalid={!!errors[key]}
        aria-describedby={
          errors[key]
            ? `${key}-err`
            : undefined
        }
        {...props}
      />

      <FieldError
        id={`${key}-err`}
        message={errors[key]}
      />
    </div>
  );

  const passwordField = (
    key,
    label,
    placeholder
  ) => (
    <div>
      <Label htmlFor={key}>{label} *</Label>

      <div className="relative mt-1.5">
        <Input
          id={key}
          type={show[key] ? "text" : "password"}
          autoComplete="new-password"
          className="pr-10"
          value={form[key]}
          onChange={set(key)}
          disabled={busy}
          aria-invalid={!!errors[key]}
          aria-describedby={
            errors[key]
              ? `${key}-err`
              : undefined
          }
          placeholder={placeholder}
        />

        <button
          type="button"
          onClick={() =>
            setShow((previous) => ({
              ...previous,
              [key]: !previous[key],
            }))
          }
          aria-label={`${show[key] ? "Hide" : "Show"
            } ${label.toLowerCase()}`}
          aria-pressed={show[key]}
          aria-controls={key}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {show[key] ? (
            <EyeOff
              className="h-4 w-4"
              aria-hidden
            />
          ) : (
            <Eye
              className="h-4 w-4"
              aria-hidden
            />
          )}
        </button>
      </div>

      <FieldError
        id={`${key}-err`}
        message={errors[key]}
      />
    </div>
  );

  return (
    <AuthLayout>
      <button
        type="button"
        onClick={onBack}
        disabled={busy}
        className="mb-4 self-start text-sm text-muted-foreground hover:text-foreground"
      >
        ← Change account type
      </button>

      <h1 className="text-2xl font-bold">
        Create your{" "}
        {type === "customer"
          ? "customer"
          : "repair provider"}{" "}
        account
      </h1>

      <p className="mt-1 text-sm text-muted-foreground">
        All fields marked * are required.
      </p>

      <form
        onSubmit={submit}
        noValidate
        className="mt-6 space-y-4"
      >
        {field("name", "Full name", {
          autoComplete: "name",
          placeholder: "e.g. Sara Al-Harbi",
        })}

        {field("email", "Email", {
          type: "email",
          autoComplete: "email",
          placeholder: "you@example.com",
        })}

        {field("phone", "Phone number", {
          type: "tel",
          autoComplete: "tel",
          placeholder: "+966 5X XXX XXXX",
        })}

        <div className="grid gap-4 sm:grid-cols-2">
          {passwordField(
            "password",
            "Password",
            "Create a password"
          )}

          {passwordField(
            "confirmPassword",
            "Confirm password",
            "Re-enter your password"
          )}
        </div>

        <p className="-mt-2 text-xs text-muted-foreground">
          At least 8 characters, including a
          letter and a number.
        </p>

        {type === "freelancer" && (
          <fieldset disabled={busy}>
            <legend className="text-sm font-medium">
              Repair categories you offer *
            </legend>

            {categoriesLoading && (
              <p
                role="status"
                className="mt-2 text-sm text-muted-foreground"
              >
                Loading repair categories…
              </p>
            )}

            {categoriesError && (
              <div className="mt-2 space-y-2">
                <FieldError
                  id="category-loading-error"
                  message={categoriesError}
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setRetry((value) => value + 1)
                  }
                >
                  Try again
                </Button>
              </div>
            )}

            {!categoriesLoading &&
              !categoriesError &&
              categories.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  No repair categories are
                  currently available.
                </p>
              )}

            <div className="mt-2 grid grid-cols-2 gap-2">
              {categories.map((category) => (
                <label
                  key={category.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                    cats.includes(category.id) &&
                    "border-primary bg-primary-soft"
                  )}
                >
                  <Checkbox
                    checked={cats.includes(
                      category.id
                    )}
                    disabled={busy}
                    onCheckedChange={(checked) =>
                      setCats((previous) =>
                        checked === true
                          ? [
                            ...new Set([
                              ...previous,
                              category.id,
                            ]),
                          ]
                          : previous.filter(
                            (id) =>
                              id !== category.id
                          )
                      )
                    }
                  />

                  {category.name}
                </label>
              ))}
            </div>

            <FieldError
              id="cat-err"
              message={errors.categoryIds}
            />
          </fieldset>
        )}

        <FieldError
          id="role-err"
          message={errors.role}
        />

        <FieldError
          id="form-err"
          message={errors.form}
        />

        <Button
          type="submit"
          className="w-full"
          disabled={
            busy ||
            (type === "freelancer" &&
              (categoriesLoading ||
                !!categoriesError ||
                categories.length === 0))
          }
        >
          {busy
            ? "Creating account…"
            : "Create account"}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-primary hover:underline"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  );
}
