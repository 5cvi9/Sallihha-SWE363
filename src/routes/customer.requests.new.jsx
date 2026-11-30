import {
  createFileRoute,
  Link,
  useNavigate,
} from "@tanstack/react-router";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  ImagePlus,
  X,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  PageHeader,
  FieldError,
  DeviceIcon,
  Panel,
} from "@/components/shared";

import { BackLink } from "@/components/layout/AppShell";

import { useAuth } from "@/context/AuthContext";

import {
  customerApi,
  categoryApi,
} from "@/lib/sallihhaApi";

import { customerKeys } from "@/hooks/useCustomerData";
import { getFormErrors } from "@/lib/api";

import {
  pageHead,
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  MAX_PHOTOS,
} from "@/lib/head";

import { cn } from "@/lib/utils";

const MIN_DESCRIPTION = 20;
const MAX_DESCRIPTION = 1000;
const MAX_TITLE = 80;
const MAX_MODEL = 60;

export const Route = createFileRoute(
  "/customer/requests/new"
)({
  head: () =>
    pageHead(
      "New Repair Request",
      "Describe your device problem and post a repair request."
    ),

  component: NewRequest,
});

function validateForm(form, photos, categories) {
  const errors = {};

  if (
    !form.categoryId ||
    !categories.some(
      (category) =>
        category.id === form.categoryId &&
        category.active
    )
  ) {
    errors.categoryId =
      "Select a valid device category.";
  }

  const title = form.title.trim();
  const model = form.deviceModel.trim();
  const description = form.description.trim();

  if (!title) {
    errors.title =
      "Give your request a short title.";
  } else if (title.length > MAX_TITLE) {
    errors.title =
      "Title must be 80 characters or fewer.";
  }

  if (model.length > MAX_MODEL) {
    errors.deviceModel =
      "Device model must be 60 characters or fewer.";
  }

  if (description.length < MIN_DESCRIPTION) {
    errors.description =
      "Describe the problem in at least 20 characters.";
  } else if (description.length > MAX_DESCRIPTION) {
    errors.description =
      "Description must be 1000 characters or fewer.";
  }

  if (
    photos.length < 1 ||
    photos.length > MAX_PHOTOS
  ) {
    errors.photos =
      "Upload between 1 and 4 photos.";
  }

  return errors;
}

function PhotoPreview({ file, index, onRemove, busy }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div className="relative">
      {preview && (
        <img
          src={preview}
          alt={`Selected photo ${index + 1}`}
          className="h-24 w-24 rounded-lg border object-cover"
        />
      )}

      <button
        type="button"
        onClick={onRemove}
        disabled={busy}
        className="absolute -right-2 -top-2 rounded-full bg-foreground p-1 text-background disabled:opacity-50"
        aria-label={`Remove photo ${index + 1}`}
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

function NewRequest() {
  const { currentUser, hydrated } = useAuth();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const submitting = useRef(false);

  const [form, setForm] = useState({
    categoryId: "",
    title: "",
    deviceModel: "",
    description: "",
  });

  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);

  const categoriesQuery = useQuery({
    queryKey: customerKeys.categories,

    queryFn: async () => {
      const response = await categoryApi.list();

      return response.data.categories;
    },

    enabled:
      hydrated &&
      currentUser?.role === "customer",

    staleTime: 60_000,
    retry: false,
  });

  const categories = (
    categoriesQuery.data ?? []
  ).filter((category) => category.active);

  const updateField = (key, value) => {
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

  const addFiles = (files) => {
    if (!files || busy) return;

    const next = [...photos];
    const messages = [];

    for (const file of Array.from(files)) {
      if (next.length >= MAX_PHOTOS) {
        messages.push(
          `You can upload up to ${MAX_PHOTOS} photos.`
        );

        break;
      }

      if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
        messages.push(
          `${file.name}: only JPG, PNG or WEBP images are allowed.`
        );

        continue;
      }

      if (file.size === 0) {
        messages.push(
          `${file.name}: the file is empty.`
        );

        continue;
      }

      if (file.size > MAX_PHOTO_BYTES) {
        messages.push(
          `${file.name}: each photo must be 5 MB or smaller.`
        );

        continue;
      }

      const duplicate = next.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified
      );

      if (duplicate) {
        messages.push(
          `${file.name}: this photo is already selected.`
        );

        continue;
      }

      next.push(file);
    }

    setPhotos(next);

    setErrors((previous) => ({
      ...previous,
      photos: messages.join(" "),
      form: "",
    }));
  };

  const removePhoto = (index) => {
    if (busy) return;

    setPhotos((previous) =>
      previous.filter((_, i) => i !== index)
    );

    setErrors((previous) => ({
      ...previous,
      photos: "",
    }));
  };

  const submit = async (event) => {
    event.preventDefault();

    if (
      submitting.current ||
      !currentUser ||
      currentUser.role !== "customer"
    ) {
      return;
    }

    const validationErrors = validateForm(
      form,
      photos,
      categories
    );

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length) {
      return;
    }

    submitting.current = true;
    setBusy(true);

    try {
      const formData = new FormData();

      formData.append(
        "categoryId",
        form.categoryId
      );

      formData.append(
        "title",
        form.title.trim()
      );

      formData.append(
        "deviceModel",
        form.deviceModel.trim()
      );

      formData.append(
        "description",
        form.description.trim()
      );

      for (const file of photos) {
        formData.append(
          "photos",
          file,
          file.name
        );
      }

      const response =
        await customerApi.createRequest(formData);

      const request = response.data.request;

      setCreated(request.id);
      setPhotos([]);

      await queryClient.invalidateQueries({
        queryKey: customerKeys.requests(
          currentUser.id
        ),
      });
    } catch (error) {
      const photoErrors = [
        "INVALID_PHOTO_TYPE",
        "PHOTO_TOO_LARGE",
        "INVALID_PHOTO_UPLOAD",
        "INVALID_PHOTO_COUNT",
        "INVALID_PHOTO_CONTENT",
        "UPLOAD_ERROR",
      ];

      if (photoErrors.includes(error.code)) {
        setErrors({
          photos: error.message,
        });
      } else {
        setErrors(getFormErrors(error));
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-lg py-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2
            className="h-7 w-7"
            aria-hidden
          />
        </span>

        <h1 className="mt-4 text-2xl font-bold">
          Your request has been posted
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Request{" "}
          <strong className="break-all text-foreground">
            {created}
          </strong>{" "}
          is now{" "}
          <strong className="text-foreground">
            Awaiting Offers
          </strong>{" "}
          and visible to repair providers in this
          category.
        </p>

        <div className="mt-6 flex justify-center gap-2">
          <Button
            onClick={() =>
              navigate({
                to: "/customer/requests/$id",
                params: { id: created },
              })
            }
          >
            View request
          </Button>

          <Button variant="outline" asChild>
            <Link to="/customer/requests">
              My Repair Requests
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink to="/customer/requests">
        My Repair Requests
      </BackLink>

      <PageHeader
        title="New Repair Request"
        description="Tell repair providers what's wrong. Clear details and photos help you get accurate offers."
      />

      <form onSubmit={submit} noValidate>
        <Panel className="space-y-5">
          <fieldset disabled={busy}>
            <legend className="text-sm font-medium">
              Device category *
            </legend>

            {categoriesQuery.isPending && (
              <div
                role="status"
                className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden
                />

                Loading repair categories…
              </div>
            )}

            {categoriesQuery.isError && (
              <div className="mt-2 space-y-2">
                <FieldError
                  id="category-load-err"
                  message={
                    categoriesQuery.error.message ||
                    "Unable to load repair categories."
                  }
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    categoriesQuery.refetch()
                  }
                >
                  Try again
                </Button>
              </div>
            )}

            {categoriesQuery.isSuccess &&
              categories.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  No repair categories are currently
                  available.
                </p>
              )}

            <div
              className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Device category"
            >
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  disabled={busy}
                  aria-checked={
                    form.categoryId === category.id
                  }
                  onClick={() =>
                    updateField(
                      "categoryId",
                      category.id
                    )
                  }
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-3 text-sm font-medium",
                    form.categoryId === category.id
                      ? "border-primary bg-primary-soft text-accent-foreground"
                      : "hover:bg-muted"
                  )}
                >
                  <DeviceIcon
                    category={category.name}
                    className="h-4 w-4"
                  />

                  {category.name}
                </button>
              ))}
            </div>

            <FieldError
              id="cat-err"
              message={errors.categoryId}
            />
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="title">
                Short title *
              </Label>

              <Input
                id="title"
                className="mt-1.5"
                maxLength={MAX_TITLE}
                value={form.title}
                disabled={busy}
                onChange={(event) =>
                  updateField(
                    "title",
                    event.target.value
                  )
                }
                placeholder="e.g. Cracked screen"
                aria-invalid={!!errors.title}
                aria-describedby={
                  errors.title
                    ? "title-err"
                    : undefined
                }
              />

              <FieldError
                id="title-err"
                message={errors.title}
              />
            </div>

            <div>
              <Label htmlFor="model">
                Device model (optional)
              </Label>

              <Input
                id="model"
                className="mt-1.5"
                maxLength={MAX_MODEL}
                value={form.deviceModel}
                disabled={busy}
                onChange={(event) =>
                  updateField(
                    "deviceModel",
                    event.target.value
                  )
                }
                placeholder="e.g. iPhone 13"
                aria-invalid={!!errors.deviceModel}
                aria-describedby={
                  errors.deviceModel
                    ? "model-err"
                    : undefined
                }
              />

              <FieldError
                id="model-err"
                message={errors.deviceModel}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between">
              <Label htmlFor="desc">
                Problem description *
              </Label>

              <span className="text-xs text-muted-foreground">
                {form.description.trim().length}/
                {MIN_DESCRIPTION} min
              </span>
            </div>

            <Textarea
              id="desc"
              rows={5}
              maxLength={MAX_DESCRIPTION}
              className="mt-1.5"
              value={form.description}
              disabled={busy}
              onChange={(event) =>
                updateField(
                  "description",
                  event.target.value
                )
              }
              placeholder="What happened? When did it start? What have you tried?"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description
                  ? "desc-err"
                  : undefined
              }
            />

            <FieldError
              id="desc-err"
              message={errors.description}
            />
          </div>

          <div>
            <p className="text-sm font-medium">
              Device photos *{" "}

              <span className="font-normal text-muted-foreground">
                (JPG, PNG or WEBP, up to 5 MB each,
                max {MAX_PHOTOS})
              </span>
            </p>

            <div className="mt-2 flex flex-wrap gap-3">
              {photos.map((file, index) => (
                <PhotoPreview
                  key={`${file.name}-${file.size}-${file.lastModified}`}
                  file={file}
                  index={index}
                  busy={busy}
                  onRemove={() =>
                    removePhoto(index)
                  }
                />
              ))}

              {photos.length < MAX_PHOTOS && (
                <label
                  className={cn(
                    "flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs text-muted-foreground",
                    busy
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer hover:border-primary hover:text-primary"
                  )}
                >
                  <ImagePlus
                    className="h-5 w-5"
                    aria-hidden
                  />

                  Add photo

                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    multiple
                    disabled={busy}
                    className="sr-only"
                    onChange={(event) => {
                      addFiles(event.target.files);

                      event.target.value = "";
                    }}
                    aria-label="Upload device photos"
                    aria-describedby="photo-err"
                  />
                </label>
              )}
            </div>

            <FieldError
              id="photo-err"
              message={errors.photos}
            />

            <p className="mt-1 text-xs text-muted-foreground">
              {photos.length} of {MAX_PHOTOS} photos
              selected. Photos are uploaded securely
              when you post your request.
            </p>
          </div>

          <FieldError
            id="form-err"
            message={errors.form}
          />

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                navigate({
                  to: "/customer/requests",
                })
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                busy ||
                !currentUser ||
                categoriesQuery.isPending ||
                categoriesQuery.isError ||
                categories.length === 0
              }
            >
              {busy ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden
                  />

                  Posting…
                </>
              ) : (
                "Post Request"
              )}
            </Button>
          </div>
        </Panel>
      </form>
    </div>
  );
}
