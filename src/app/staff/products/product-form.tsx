"use client";

import Link from "next/link";
import { useActionState } from "react";
import { WEATHER_TAGS, weatherTagLabel } from "@/weather/gear-match";
import { saveProductFromForm, type ProductFormState, type ProductFormValues } from "./actions";

interface ProductFormProps {
  productId?: string;
  initialValues: ProductFormValues;
  categories: { id: string; name: string }[];
  submitLabel: string;
}

export function ProductForm({
  productId,
  initialValues,
  categories,
  submitLabel,
}: ProductFormProps) {
  const initialState: ProductFormState = {
    values: initialValues,
    errors: {},
    message: null,
  };
  const [state, formAction, pending] = useActionState(saveProductFromForm, initialState);
  const isNew = productId === undefined;

  return (
    <form action={formAction} noValidate className="flex max-w-xl flex-col gap-4">
      {productId !== undefined && <input type="hidden" name="productId" value={productId} />}
      {!pending && state.message !== null && (
        <p role="alert" className="brand-alert-error text-sm">
          {state.message}
        </p>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Name
        <input
          name="name"
          type="text"
          defaultValue={state.values.name}
          className="brand-input"
        />
        {state.errors.name !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.name}</span>
        )}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Category
        <select
          key={state.values.categoryId}
          name="categoryId"
          defaultValue={state.values.categoryId}
          className="brand-input"
        >
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {state.errors.categoryId !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.categoryId}</span>
        )}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Description
        <textarea
          name="description"
          rows={4}
          defaultValue={state.values.description}
          className="brand-input"
        />
        {state.errors.description !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.description}</span>
        )}
      </label>

      {isNew && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Initial variant SKU
              <input
                name="sku"
                type="text"
                defaultValue={state.values.sku ?? ""}
                placeholder="e.g. HCS-LANTERN-01"
                className="brand-input"
              />
              {state.errors.sku !== undefined && (
                <span className="text-xs font-medium text-danger">{state.errors.sku}</span>
              )}
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Initial variant label
              <input
                name="variantLabel"
                type="text"
                defaultValue={state.values.variantLabel ?? "Standard"}
                placeholder="e.g. Standard or 2P / Olive"
                className="brand-input"
              />
              {state.errors.variantLabel !== undefined && (
                <span className="text-xs font-medium text-danger">{state.errors.variantLabel}</span>
              )}
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Price (JPY, min ¥50)
              <input
                name="price"
                type="text"
                inputMode="numeric"
                defaultValue={state.values.price ?? ""}
                className="brand-input tabular-nums"
              />
              {state.errors.price !== undefined && (
                <span className="text-xs font-medium text-danger">{state.errors.price}</span>
              )}
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              Initial stock
              <input
                name="stock"
                type="text"
                inputMode="numeric"
                defaultValue={state.values.stock ?? "0"}
                className="brand-input tabular-nums"
              />
              {state.errors.stock !== undefined && (
                <span className="text-xs font-medium text-danger">{state.errors.stock}</span>
              )}
            </label>
          </div>
        </>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Picture URLs (one per line, optional)
        <textarea
          name="pictures"
          rows={3}
          defaultValue={state.values.pictures}
          className="brand-input"
        />
        {state.errors.pictures !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.pictures}</span>
        )}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        360° spin frame URLs (one per line, optional)
        <textarea
          name="spinFrames"
          rows={3}
          defaultValue={state.values.spinFrames}
          placeholder="Ordered frame URLs for 360° turntable view"
          className="brand-input"
        />
        {state.errors.spinFrames !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.spinFrames}</span>
        )}
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-foreground">Weather suitability (optional)</legend>
        <div className="flex flex-wrap gap-3 pt-1">
          {WEATHER_TAGS.map((tag) => (
            <label key={tag} className="inline-flex items-center gap-1.5 text-sm text-foreground">
              <input
                type="checkbox"
                name="weatherTags"
                value={tag}
                defaultChecked={state.values.weatherTags.includes(tag)}
                className="accent-forest"
              />
              {weatherTagLabel(tag)}
            </label>
          ))}
        </div>
        {state.errors.weatherTags !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.weatherTags}</span>
        )}
      </fieldset>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        Comfort temperature rating (°C, optional)
        <input
          name="tempRatingC"
          type="text"
          inputMode="numeric"
          defaultValue={state.values.tempRatingC}
          placeholder="e.g. -2 for sleeping bags or 5 for liners"
          className="brand-input max-w-xs tabular-nums"
        />
        {state.errors.tempRatingC !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.tempRatingC}</span>
        )}
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
        3D model URL (.glb, optional)
        <input
          name="modelUrl"
          type="text"
          defaultValue={state.values.modelUrl}
          placeholder="/models/prod-titanium-mug.glb"
          className="brand-input"
        />
        {state.errors.modelUrl !== undefined && (
          <span className="text-xs font-medium text-danger">{state.errors.modelUrl}</span>
        )}
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Weight (grams, optional)
          <input
            name="weightGrams"
            type="text"
            inputMode="numeric"
            defaultValue={state.values.weightGrams}
            placeholder="e.g. 280"
            className="brand-input tabular-nums"
          />
          {state.errors.weightGrams !== undefined && (
            <span className="text-xs font-medium text-danger">{state.errors.weightGrams}</span>
          )}
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
          Packed volume (mL, optional)
          <input
            name="packedVolumeMl"
            type="text"
            inputMode="numeric"
            defaultValue={state.values.packedVolumeMl}
            placeholder="e.g. 680"
            className="brand-input tabular-nums"
          />
          {state.errors.packedVolumeMl !== undefined && (
            <span className="text-xs font-medium text-danger">{state.errors.packedVolumeMl}</span>
          )}
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input name="onSale" type="checkbox" defaultChecked={state.values.onSale} className="accent-forest" />
        On sale (visible to customers)
      </label>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button type="submit" disabled={pending} className="brand-btn-primary">
          {submitLabel}
        </button>
        <Link href="/staff/products" className="brand-link text-sm font-medium">
          Cancel
        </Link>
      </div>
    </form>
  );
}
