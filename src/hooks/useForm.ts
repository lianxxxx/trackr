"use client";

import { useState } from "react";
import type { z } from "zod";
import { friendlyError } from "@/lib/errors";
import { validate, type FieldErrors } from "@/lib/schemas";

interface Options<V, S extends z.ZodType> {
  schema: S;
  initial: V;
  onSubmit: (data: z.output<S>) => Promise<void>;
  /** Reshape the raw values before they are checked. */
  prepare?: (values: V) => unknown;
}

/**
 * Shared form behavior: check on submit, show one message per field, move
 * focus to the first problem, block double submits, and keep what was typed
 * when saving fails.
 */
export function useForm<V extends object, S extends z.ZodType>({
  schema,
  initial,
  onSubmit,
  prepare,
}: Options<V, S>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const update = (changes: Partial<V>) => {
    setValues((prev) => ({ ...prev, ...changes }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const field of [...Object.keys(changes), "form"]) delete next[field];
      return next;
    });
  };

  const clearError = (field: string) =>
    setErrors((prev) => ({ ...prev, [field]: "" }));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const result = validate(schema, prepare ? prepare(values) : values);
    if (result.errors) {
      setErrors(result.errors);
      const invalid = result.errors;
      Array.from(form.elements)
        .find(
          (el): el is HTMLElement =>
            el instanceof HTMLElement &&
            Boolean(invalid[el.getAttribute("name") ?? ""]),
        )
        ?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await onSubmit(result.data);
    } catch (error) {
      setErrors({ form: friendlyError(error) });
    } finally {
      setBusy(false);
    }
  };

  return { values, errors, busy, update, clearError, handleSubmit };
}
