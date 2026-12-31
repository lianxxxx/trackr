"use client";

import { useState } from "react";
import type { z } from "zod";
import { useLanguage } from "@/hooks/useCopy";
import { friendlyError } from "@/lib/errors";
import { newId } from "@/lib/id";
import { validate, type FieldErrors } from "@/lib/schemas";

/** Every try of one open form uses the same id, so nothing is saved twice. */
export interface Attempt {
  id: string;
  /** An earlier try failed. It may still have reached the database. */
  again: boolean;
}

interface Options<V, S extends z.ZodType> {
  schema: S;
  initial: V;
  onSubmit: (data: z.output<S>, attempt: Attempt) => Promise<void>;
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
  // The messages are in the language they were made in, so they go with it.
  const language = useLanguage();
  const [checkedIn, setCheckedIn] = useState(language);
  if (checkedIn !== language) {
    setCheckedIn(language);
    setErrors({});
  }
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState<Attempt>(() => ({ id: newId(), again: false }));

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
      await onSubmit(result.data, attempt);
    } catch (error) {
      setAttempt((last) => ({ ...last, again: true }));
      setErrors({ form: friendlyError(error) });
    } finally {
      setBusy(false);
    }
  };

  return { values, errors, busy, update, clearError, handleSubmit };
}
