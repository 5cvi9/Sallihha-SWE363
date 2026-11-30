
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

import {
  PageHeader,
  Panel,
  FieldError,
  RatingLine,
  EmptyState,
} from "@/components/shared";

import { useFreelancerData } from "@/hooks/useFreelancerData";
import { useAuth } from "@/context/AuthContext";
import { freelancerApi } from "@/lib/sallihhaApi";
import { getFormErrors } from "@/lib/api";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/freelancer/profile")({
  head: () =>
    pageHead(
      "My Profile & Services",
      "Edit your public profile and offered repair categories."
    ),
  component: Profile,
});

function Profile() {
  const {
    profile,
    categories,
    rating,
    loading,
    error,
    retry,
    refresh,
  } = useFreelancerData();

  const { refreshSession } = useAuth();

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"
      >
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading profile…
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Unable to load profile"
        description={error.message}
        action={
          <Button onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  }

  if (!profile) return null;

  return (
    <ProfileForm
      key={profile.id}
      profile={profile}
      categories={categories}
      rating={rating}
      refresh={refresh}
      refreshSession={refreshSession}
    />
  );
}

function ProfileForm({
  profile,
  categories,
  rating,
  refresh,
  refreshSession,
}) {
  const [form, setForm] = useState({
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    city: profile.city ?? "",
    bio: profile.bio ?? "",
  });

  const [cats, setCats] = useState(
    profile.categoryIds ?? []
  );

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const options = categories.filter(
    (category) =>
      category.active ||
      (profile.categoryIds ?? []).includes(category.id)
  );

  const change = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  const save = async (event) => {
    event.preventDefault();

    if (busy) return;

    const input = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      bio: form.bio.trim(),
      categoryIds: [...new Set(cats)],
    };

    const validation = {};

    if (!input.name || input.name.length > 100) {
      validation.name =
        "Enter a full name between 1 and 100 characters.";
    }

    if (!/^\+?[0-9\s-]{8,15}$/.test(input.phone)) {
      validation.phone =
        "Enter a valid phone number.";
    }

    if (input.city.length > 100) {
      validation.city =
        "City must be 100 characters or fewer.";
    }

    if (input.bio.length > 400) {
      validation.bio =
        "Bio must be 400 characters or fewer.";
    }

    if (input.categoryIds.length === 0) {
      validation.categoryIds =
        "Select at least one repair category.";
    }

    setErrors(validation);

    if (Object.keys(validation).length > 0) {
      return;
    }

    setBusy(true);

    try {
      const response =
        await freelancerApi.updateProfile(input);

      const updated = response.data.profile;

      setForm({
        name: updated.name ?? "",
        phone: updated.phone ?? "",
        city: updated.city ?? "",
        bio: updated.bio ?? "",
      });

      setCats(updated.categoryIds ?? []);
      setErrors({});

      toast.success("Profile saved", {
        description:
          "Customers can now see your updated profile.",
      });

      try {
        await refresh();
        await refreshSession();
      } catch {
        toast.warning(
          "Profile saved. Refresh the page to see the latest information."
        );
      }
    } catch (error) {
      setErrors(getFormErrors(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="My Profile & Services"
        description={
          <>
            Public rating:{" "}
            <RatingLine {...rating} />
          </>
        }
      />

      <form onSubmit={save} noValidate>
        <Panel className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">
                Full name *
              </Label>

              <Input
                id="name"
                className="mt-1.5"
                value={form.name}
                maxLength={100}
                disabled={busy}
                onChange={(e) =>
                  change("name", e.target.value)
                }
                aria-invalid={!!errors.name}
              />

              <FieldError
                id="name-error"
                message={errors.name}
              />
            </div>

            <div>
              <Label htmlFor="phone">
                Phone *
              </Label>

              <Input
                id="phone"
                type="tel"
                className="mt-1.5"
                value={form.phone}
                maxLength={16}
                disabled={busy}
                onChange={(e) =>
                  change("phone", e.target.value)
                }
                aria-invalid={!!errors.phone}
              />

              <FieldError
                id="phone-error"
                message={errors.phone}
              />
            </div>

            <div>
              <Label htmlFor="email">
                Email
              </Label>

              <Input
                id="email"
                className="mt-1.5"
                value={profile.email ?? ""}
                disabled
              />
            </div>

            <div>
              <Label htmlFor="city">
                City
              </Label>

              <Input
                id="city"
                className="mt-1.5"
                value={form.city}
                maxLength={100}
                disabled={busy}
                onChange={(e) =>
                  change("city", e.target.value)
                }
              />

              <FieldError
                id="city-error"
                message={errors.city}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between">
              <Label htmlFor="bio">
                About your services
              </Label>

              <span className="text-xs text-muted-foreground">
                {form.bio.length}/400
              </span>
            </div>

            <Textarea
              id="bio"
              rows={4}
              maxLength={400}
              className="mt-1.5"
              value={form.bio}
              disabled={busy}
              onChange={(e) =>
                change("bio", e.target.value)
              }
            />

            <FieldError
              id="bio-error"
              message={errors.bio}
            />
          </div>

          <fieldset disabled={busy}>
            <legend className="text-sm font-medium">
              Repair categories *
            </legend>

            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {options.map((category) => (
                <label
                  key={category.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                    cats.includes(category.id) &&
                      "border-primary bg-primary-soft"
                  )}
                >
                  <Checkbox
                    checked={cats.includes(category.id)}
                    disabled={
                      busy ||
                      (!category.active &&
                        !cats.includes(category.id))
                    }
                    onCheckedChange={(checked) => {
                      setCats((previous) =>
                        checked === true
                          ? [...new Set([
                              ...previous,
                              category.id,
                            ])]
                          : previous.filter(
                              (id) => id !== category.id
                            )
                      );

                      setErrors((previous) => ({
                        ...previous,
                        categoryIds: "",
                      }));
                    }}
                  />

                  {category.name}
                  {!category.active && " (inactive)"}
                </label>
              ))}
            </div>

            <FieldError
              id="categories-error"
              message={errors.categoryIds}
            />
          </fieldset>

          <FieldError
            id="form-error"
            message={errors.form}
          />

          <div className="flex justify-end border-t pt-4">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </Panel>
      </form>
    </div>
  );
}
