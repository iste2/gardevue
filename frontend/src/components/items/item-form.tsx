import { zodResolver } from "@hookform/resolvers/zod"
import { SparklesIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

import { ImageUpload } from "./image-upload"

const itemSchema = z.object({
  description: z
    .string()
    .min(1, "Beschreibung ist erforderlich.")
    .max(1000, "Beschreibung darf maximal 1000 Zeichen lang sein."),
  image: z.instanceof(File, { message: "Bild ist erforderlich." }).nullable(),
  public: z.boolean(),
})

type ItemFormValues = z.infer<typeof itemSchema>

interface ItemFormProps {
  defaultValues?: {
    description: string
    public: boolean
    imageUrl?: string
  }
  onSubmit: (data: FormData) => void
  onAiEnhance?: (data: FormData) => void
  isSubmitting: boolean
}

export function ItemForm({ defaultValues, onSubmit, onAiEnhance, isSubmitting }: ItemFormProps) {
  const isEdit = !!defaultValues

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(
      isEdit
        ? itemSchema.extend({ image: z.instanceof(File).nullable() })
        : itemSchema.extend({
            image: z.instanceof(File, { message: "Bild ist erforderlich." }),
          })
    ),
    defaultValues: {
      description: defaultValues?.description ?? "",
      image: null,
      public: defaultValues?.public ?? false,
    },
  })

  function handleSubmit(values: ItemFormValues) {
    const formData = new FormData()
    if (values.image) {
      formData.append("image", values.image)
    }
    formData.append("description", values.description)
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
          name="image"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel>Bild</FieldLabel>
              <ImageUpload
                value={field.value ?? defaultValues?.imageUrl ?? null}
                onChange={(file) => field.onChange(file)}
              />
              {fieldState.invalid && (
                <FieldError errors={[fieldState.error]} />
              )}
            </Field>
          )}
        />

        <Controller
          name="description"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="description">Beschreibung</FieldLabel>
              <Textarea
                {...field}
                id="description"
                placeholder="Beschreibe das Kleidungsstück..."
                aria-invalid={fieldState.invalid}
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
        {onAiEnhance && (
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={isSubmitting}
            onClick={() => form.handleSubmit((values) => {
              const formData = new FormData()
              if (values.image) {
                formData.append("image", values.image)
              }
              formData.append("description", values.description)
              formData.append("public", String(values.public))
              onAiEnhance(formData)
            })()}
          >
            <SparklesIcon className="mr-2 size-4" />
            KI optimieren
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? "Speichern..." : "Speichern"}
        </Button>
      </div>
    </form>
  )
}
