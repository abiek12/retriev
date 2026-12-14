import { useState } from "react";
import { FileText, KeyRound, Link, Text } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Controller,
  useForm,
  type Control,
  type FieldValues,
  type FieldPath,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  createKnowledgeRequestSchema,
  updateKnowledgeRequestSchema,
  knowledgeFileMimeTypeSchema,
  type CreateKnowledgeRequestDto,
  type UpdateKnowledgeRequestDto,
  type KnowledgeResponseDto,
} from "@repo/shared";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useApiKeys } from "@/features/settings/hooks/useApiKeys";
import {
  completeKnowledgeUpload,
  createKnowledge,
  getKnowledge,
  updateKnowledge,
} from "../api";
import type { KnowledgeFormModalProps } from "../types";

const ErrorMessage = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  ) : null;

function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  multiline = false,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  placeholder: string;
  multiline?: boolean;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        // These wrappers do not forward refs in React 18; use controlled values.
        const props = {
          id: `knowledge-${name}`,
          name: field.name,
          value: String(field.value ?? ""),
          onChange: field.onChange,
          onBlur: field.onBlur,
          placeholder,
          "aria-invalid": fieldState.invalid,
        };
        return (
          <Field>
            <FieldLabel htmlFor={props.id}>{label}</FieldLabel>
            {multiline ? (
              <Textarea
                {...props}
                rows={name === "content" ? 8 : undefined}
                className={
                  name === "content"
                    ? "h-48 resize-none overflow-y-auto"
                    : undefined
                }
                style={
                  name === "content" ? { fieldSizing: "fixed" } : undefined
                }
              />
            ) : (
              <Input {...props} type={name === "url" ? "url" : "text"} />
            )}
            <ErrorMessage message={fieldState.error?.message} />
          </Field>
        );
      }}
    />
  );
}

function MetadataFields<T extends FieldValues>({
  control,
}: {
  control: Control<T>;
}) {
  return (
    <>
      <FormTextField
        control={control}
        name={"title" as FieldPath<T>}
        label="Title *"
        placeholder="Customer support FAQ"
      />
      <FormTextField
        control={control}
        name={"description" as FieldPath<T>}
        label="Description"
        placeholder="Describe this knowledge source"
        multiline
      />
    </>
  );
}

function FormActions({
  pending,
  edit,
  onClose,
}: {
  pending: boolean;
  edit?: boolean;
  onClose: () => void;
}) {
  return (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={onClose}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={pending}>
        {pending && <Spinner />}
        {pending
          ? edit
            ? "Updating…"
            : "Creating…"
          : edit
            ? "Update Knowledge"
            : "Create Knowledge"}
      </Button>
    </DialogFooter>
  );
}

function reportError(error: unknown) {
  const message = isAxiosError(error)
    ? error.response?.data?.error?.message
    : undefined;
  return typeof message === "string"
    ? message
    : "Unable to save knowledge. Please try again.";
}

type FormProps = {
  onClose: () => void;
  onSaved: (knowledge: KnowledgeResponseDto) => void;
  onBusyChange: (busy: boolean) => void;
};

function CreateKnowledgeForm({ onClose, onSaved, onBusyChange }: FormProps) {
  const navigate = useNavigate();
  const keysQuery = useApiKeys();
  const hasEmbeddingConfig = keysQuery.data?.data.some(
    (key) =>
      !key.isPlatform && key.type === "embedding" && key.provider === "openai",
  );
  const [file, setFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string>();
  const form = useForm<CreateKnowledgeRequestDto>({
    resolver: zodResolver(createKnowledgeRequestSchema),
    defaultValues: { title: "", description: "", type: "text", content: "" },
  });
  const type = form.watch("type");
  const pending = form.formState.isSubmitting;

  const changeType = (type: CreateKnowledgeRequestDto["type"]) => {
    const shared = {
      title: form.getValues("title"),
      description: form.getValues("description") ?? "",
    };
    setFile(null);
    setSubmitError(undefined);
    switch (type) {
      case "text":
        form.reset({ ...shared, type, content: "" });
        break;
      case "file":
        form.reset({
          ...shared,
          type,
          fileName: "",
          mimeType: "application/pdf",
          sizeBytes: 0,
        });
        break;
      case "url":
        form.reset({ ...shared, type, url: "" });
        break;
    }
  };

  const submit = async (payload: CreateKnowledgeRequestDto) => {
    setSubmitError(undefined);
    if (!keysQuery.isSuccess || !hasEmbeddingConfig) return;
    if (payload.type === "file" && !file) {
      form.setError("fileName", { message: "Choose a PDF or TXT file." });
      return;
    }
    onBusyChange(true);
    try {
      const created = await createKnowledge(payload);
      let saved: KnowledgeResponseDto = created;
      if (payload.type === "file" && file) {
        if (!("upload" in created) || !created.upload)
          throw new Error("Missing upload instructions");
        const upload = await fetch(created.upload.url, {
          method: created.upload.method,
          headers: created.upload.headers,
          body: file,
          credentials: "omit",
        });
        if (!upload.ok) throw new Error("Upload failed");
        await completeKnowledgeUpload(created.id);
        saved = await getKnowledge(created.id);
      }
      onSaved(saved);
      toast.success("Knowledge created successfully");
      onClose();
    } catch (error) {
      setSubmitError(reportError(error));
      if (isAxiosError(error) && error.response?.status === 409) {
        await keysQuery.refetch();
      }
    } finally {
      onBusyChange(false);
    }
  };

  if (keysQuery.isPending || keysQuery.isError || !hasEmbeddingConfig) {
    return (
      <div className="flex flex-col gap-5">
        {keysQuery.isPending ? (
          <div
            role="status"
            className="flex items-center gap-2 py-4 text-sm text-muted-foreground"
          >
            <Spinner />
            Checking embedding configuration…
          </div>
        ) : keysQuery.isError ? (
          <ErrorMessage message="Could not check your embedding configuration. Please try again." />
        ) : (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-4"
          >
            <p className="font-medium text-destructive">
              Embedding API key required
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Configure an OpenAI embedding API key before adding knowledge.
            </p>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {keysQuery.isError ? (
            <Button
              type="button"
              disabled={keysQuery.isFetching}
              onClick={() => void keysQuery.refetch()}
            >
              {keysQuery.isFetching && <Spinner />}
              Retry
            </Button>
          ) : !keysQuery.isPending ? (
            <Button
              type="button"
              onClick={() => {
                onClose();
                navigate("/settings", {
                  state: { openApiKeys: true, apiKeyType: "embedding" },
                });
              }}
            >
              <KeyRound aria-hidden="true" />
              Configure embeddings
            </Button>
          ) : null}
        </DialogFooter>
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      className="flex flex-col gap-5"
      noValidate
    >
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-5">
        <MetadataFields control={form.control} />
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Source type</legend>
          <div className="grid grid-cols-3 gap-1 rounded-lg border bg-muted/40 p-1">
            {(
              [
                { value: "text", label: "Text", icon: Text },
                { value: "file", label: "File", icon: FileText },
                { value: "url", label: "URL", icon: Link },
              ] as const
            ).map(({ value, label, icon: Icon }) => (
              <label key={value} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="knowledge-source-type"
                  value={value}
                  checked={type === value}
                  onChange={() => changeType(value)}
                  className="peer sr-only"
                />
                <span className="flex h-9 items-center justify-center gap-2 rounded-md border border-transparent text-sm font-medium text-muted-foreground transition-colors hover:bg-muted peer-checked:border-border peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {type === "text" && (
          <FormTextField
            control={form.control}
            name="content"
            label="Content *"
            placeholder="Enter your knowledge content"
            multiline
          />
        )}
        {type === "url" && (
          <FormTextField
            control={form.control}
            name="url"
            label="Source URL *"
            placeholder="https://example.com/document.pdf"
          />
        )}
        {type === "file" && (
          <Field>
            <FieldLabel htmlFor="knowledge-file">File *</FieldLabel>
            <Input
              id="knowledge-file"
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              aria-invalid={
                form.getFieldState("fileName").invalid ||
                form.getFieldState("sizeBytes").invalid ||
                form.getFieldState("mimeType").invalid
              }
              onChange={(event) => {
                const selected = event.target.files?.[0] ?? null;
                setFile(selected);
                form.clearErrors(["fileName", "mimeType", "sizeBytes"]);
                form.setValue("fileName", selected?.name ?? "");
                form.setValue("sizeBytes", selected?.size ?? 0);
                const mime =
                  selected?.type ||
                  (selected?.name.toLowerCase().endsWith(".txt")
                    ? "text/plain"
                    : "application/pdf");
                const parsed = knowledgeFileMimeTypeSchema.safeParse(mime);
                form.setValue(
                  "mimeType",
                  parsed.success ? parsed.data : "application/pdf",
                );
                if (selected && !parsed.success) {
                  form.setValue("fileName", "");
                  form.setError("fileName", {
                    message: "Choose a PDF or TXT file.",
                  });
                }
              }}
            />
            <p className="text-xs text-muted-foreground">
              PDF or TXT, up to 10 MB.
            </p>
            <ErrorMessage
              message={form.getFieldState("fileName").error?.message}
            />
            <ErrorMessage
              message={form.getFieldState("sizeBytes").error?.message}
            />
            <ErrorMessage
              message={form.getFieldState("mimeType").error?.message}
            />
          </Field>
        )}
      </fieldset>
      <ErrorMessage message={submitError} />
      <FormActions pending={pending} onClose={onClose} />
    </form>
  );
}

function EditKnowledgeForm({
  knowledge,
  onClose,
  onSaved,
  onBusyChange,
}: FormProps & { knowledge: KnowledgeResponseDto }) {
  const [submitError, setSubmitError] = useState<string>();
  const form = useForm<UpdateKnowledgeRequestDto>({
    resolver: (values, context, options) =>
      zodResolver(updateKnowledgeRequestSchema)(
        {
          ...values,
          description: values.description?.trim()
            ? values.description
            : undefined,
        },
        context,
        options,
      ),
    defaultValues: {
      title: knowledge.title,
      description: knowledge.description ?? "",
    },
  });
  const pending = form.formState.isSubmitting;
  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handleSubmit(async (payload) => {
        setSubmitError(undefined);
        if (knowledge.description && !payload.description) {
          form.setError("description", {
            message: "Enter a description to replace the existing description.",
          });
          return;
        }
        onBusyChange(true);
        try {
          await updateKnowledge(knowledge.id, payload);
          const saved = await getKnowledge(knowledge.id);
          onSaved(saved);
          toast.success("Knowledge updated successfully");
          onClose();
        } catch (error) {
          setSubmitError(reportError(error));
        } finally {
          onBusyChange(false);
        }
      })}
    >
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-5">
        <MetadataFields control={form.control} />
        <p className="text-sm text-muted-foreground">
          You can update the title and description. Create a new knowledge
          source to change its content or type.
        </p>
      </fieldset>
      <ErrorMessage message={submitError} />
      <FormActions pending={pending} edit onClose={onClose} />
    </form>
  );
}

export const KnowledgeFormModal = ({
  open,
  selectedKnowledge,
  onClose,
  onSaved,
}: KnowledgeFormModalProps) => {
  const [busy, setBusy] = useState(false);
  const props: FormProps = {
    onClose,
    onSaved: (knowledge) => onSaved?.(knowledge),
    onBusyChange: setBusy,
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-150 [&>button]:cursor-pointer">
        <DialogHeader>
          <DialogTitle>
            {selectedKnowledge ? "Edit" : "Create"} Knowledge
          </DialogTitle>
          <DialogDescription>
            {selectedKnowledge
              ? "Update your knowledge source details."
              : "Add text, upload a file, or import a URL for your AI agents."}
          </DialogDescription>
        </DialogHeader>
        {open &&
          (selectedKnowledge ? (
            <EditKnowledgeForm
              key={selectedKnowledge.id}
              {...props}
              knowledge={selectedKnowledge}
            />
          ) : (
            <CreateKnowledgeForm {...props} />
          ))}
      </DialogContent>
    </Dialog>
  );
};
