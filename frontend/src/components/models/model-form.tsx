import { zodResolver } from "@hookform/resolvers/zod"
import { SparklesIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

import { ImageUpload } from "../items/image-upload"

const genderOptions = [
  { value: "female", label: "Weiblich" },
  { value: "male", label: "Männlich" },
  { value: "diverse", label: "Divers" },
] as const

const bodyTypeOptions = [
  { value: "ectomorph", label: "Ectomorph (schlank)" },
  { value: "mesomorph", label: "Mesomorph (athletisch)" },
  { value: "endomorph", label: "Endomorph (kräftig)" },
] as const

const modelSchema = z.object({
  face_image: z.instanceof(File, { message: "Gesichtsfoto ist erforderlich." }).nullable(),
  name: z.string().max(200, "Name darf maximal 200 Zeichen lang sein.").optional().default(""),
  gender: z.enum(["male", "female", "diverse"], {
    required_error: "Geschlecht ist erforderlich.",
  }),
  body_type: z.enum(["ectomorph", "mesomorph", "endomorph"], {
    required_error: "Körpertyp ist erforderlich.",
  }),
  height: z.coerce
    .number({ required_error: "Größe ist erforderlich." })
    .min(100, "Mindestens 100 cm")
    .max(250, "Maximal 250 cm"),
  public: z.boolean(),
})

type ModelFormValues = z.infer<typeof modelSchema>

interface ModelFormProps {
  defaultValues?: {
    name: string
    gender: "male" | "female" | "diverse"
    body_type: "ectomorph" | "mesomorph" | "endomorph"
    height: number
    public: boolean
    faceImageUrl?: string
  }
  onSubmit: (data: FormData) => void
  onAiGenerate?: (data: FormData) => void
  isSubmitting: boolean
}

export function ModelForm({ defaultValues, onSubmit, onAiGenerate, isSubmitting }: ModelFormProps) {
  const isEdit = !!defaultValues

  const form = useForm<ModelFormValues>({
    resolver: zodResolver(
      isEdit
        ? modelSchema.extend({ face_image: z.instanceof(File).nullable() })
        : modelSchema.extend({
            face_image: z.instanceof(File, { message: "Gesichtsfoto ist erforderlich." }),
          })
    ),
    defaultValues: {
      face_image: null,
      name: defaultValues?.name ?? "",
      gender: defaultValues?.gender ?? (null as unknown as "male"),
      body_type: defaultValues?.body_type ?? (null as unknown as "ectomorph"),
      height: defaultValues?.height ?? (undefined as unknown as number),
      public: defaultValues?.public ?? false,
    },
  })

  function handleSubmit(values: ModelFormValues) {
    const formData = new FormData()
    if (values.face_image) {
      formData.append("face_image", values.face_image)
    }
    formData.append("name", values.name ?? "")
    formData.append("gender", values.gender)
    formData.append("body_type", values.body_type)
    formData.append("height", String(values.height))
    formData.append("public", String(values.public))
    onSubmit(formData)
  }

  return (
    <form
      onSubmit={form.handleSubmit(handleSubmit)}
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <Controller
          name="face_image"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel>Gesichtsfoto</FieldLabel>
              <ImageUpload
                value={field.value ?? defaultValues?.faceImageUrl ?? null}
                onChange={(file) => field.onChange(file)}
              />
              {fieldState.invalid && (
                <FieldError errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />

        <Controller
          name="name"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="name">Name (optional)</FieldLabel>
              <Input
                {...field}
                id="name"
                placeholder="z.B. Sommerlook-Model"
              />
              {fieldState.invalid && (
                <FieldError errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />

        <Controller
          name="gender"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel>Geschlecht</FieldLabel>
              <Select value={field.value || null} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Geschlecht wählen">
                    {genderOptions.find((o) => o.value === field.value)?.label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {genderOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && (
                <FieldError errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />

        <Controller
          name="body_type"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel>Körpertyp</FieldLabel>
              <Select value={field.value || null} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Körpertyp wählen">
                    {bodyTypeOptions.find((o) => o.value === field.value)?.label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {bodyTypeOptions.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && (
                <FieldError errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />

        <Controller
          name="height"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="height">Körpergröße (cm)</FieldLabel>
              <Input
                {...field}
                id="height"
                type="number"
                min={100}
                max={250}
                placeholder="175"
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value))}
              />
              {fieldState.invalid && (
                <FieldError errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />

        <Controller
          name="public"
          control={form.control}
          render={({ field }) => (
            <Field orientation="horizontal">
              <FieldLabel htmlFor="public">Öffentlich</FieldLabel>
              <Switch
                id="public"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </Field>
          )}
        />
      </FieldGroup>

      <div className="flex gap-2">
        {onAiGenerate && (
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={isSubmitting}
            onClick={() => form.handleSubmit((values) => {
              const formData = new FormData()
              if (values.face_image) {
                formData.append("face_image", values.face_image)
              }
              formData.append("name", values.name ?? "")
              formData.append("gender", values.gender)
              formData.append("body_type", values.body_type)
              formData.append("height", String(values.height))
              formData.append("public", String(values.public))
              onAiGenerate(formData)
            })()}
          >
            <SparklesIcon className="mr-2 size-4" />
            KI generieren
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? "Speichern..." : "Speichern"}
        </Button>
      </div>
    </form>
  )
}
