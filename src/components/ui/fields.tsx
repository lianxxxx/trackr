"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TbEye, TbEyeOff, TbX } from "react-icons/tb";
import { cleanAmount, displayAmount } from "@/lib/money";
import { focusRing } from "@/lib/styles";

const control =
  "peer w-full rounded-xl border bg-white dark:bg-slate-900 px-4 pt-5 pb-2 text-base sm:text-sm text-slate-900 dark:text-slate-50 outline-none transition-colors focus:border-blue-400 focus:ring-1 focus:ring-blue-400 disabled:opacity-60";
const normalBorder = "border-slate-200 dark:border-slate-700";
const errorBorder = "border-red-400 dark:border-red-400";
const labelBase =
  "absolute left-4 top-1.5 text-xs text-slate-500 dark:text-slate-400 pointer-events-none transition-all";
// Sits inside an empty box, moves up when it has focus or a value.
const labelFloating =
  "peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1.5 peer-focus:text-xs peer-focus:text-blue-500";

interface Shared {
  label: string;
  error?: string;
  hint?: string;
}

function useField({ error, hint }: Shared) {
  const id = useId();
  const noteId = `${id}-note`;
  return {
    noteId,
    aria: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error || hint ? noteId : undefined,
    },
    border: error ? errorBorder : normalBorder,
  };
}

function Note({ id, error, hint }: { id: string } & Omit<Shared, "label">) {
  if (!error && !hint) return null;
  return (
    <p
      id={id}
      className={`mt-1 px-1 text-xs ${error ? "text-red-500 dark:text-red-400" : "text-slate-500 dark:text-slate-400"}`}
    >
      {error || hint}
    </p>
  );
}

type TextFieldProps = Shared &
  Omit<React.ComponentProps<"input">, "onChange" | "id" | "placeholder"> & {
    onValue: (value: string) => void;
    action?: React.ReactNode;
  };

export function TextField({
  label,
  error,
  hint,
  onValue,
  action,
  className = "",
  ...props
}: TextFieldProps) {
  const { aria, noteId, border } = useField({ label, error, hint });
  const ref = useRef<HTMLInputElement>(null);

  // Keep what was typed or autofilled before the page finished loading.
  useEffect(() => {
    const typed = ref.current?.value;
    if (typed && typed !== props.value) onValue(typed);
    // Only once, right after the page loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="relative">
        <input
          ref={ref}
          {...props}
          {...aria}
          placeholder=" "
          onChange={(e) => onValue(e.target.value)}
          className={`${control} ${border} ${action ? "pr-12" : ""} ${className}`}
        />
        <label htmlFor={aria.id} className={`${labelBase} ${labelFloating}`}>
          {label}
        </label>
        {action}
      </div>
      <Note id={noteId} error={error} hint={hint} />
    </div>
  );
}

const inlineAction = `absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer ${focusRing}`;

export function PasswordField(props: Omit<TextFieldProps, "action" | "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      action={
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible(!visible)}
          className={inlineAction}
        >
          {visible ? <TbEyeOff size={18} /> : <TbEye size={18} />}
        </button>
      }
    />
  );
}

/** Holds a plain number string ("1500.5") and shows it with commas. */
export function AmountField({
  value,
  onValue,
  allowNegative = false,
  ...props
}: Omit<TextFieldProps, "value"> & { value: string; allowNegative?: boolean }) {
  return (
    <TextField
      {...props}
      // The iPhone decimal keypad has no minus key.
      inputMode={allowNegative ? "text" : "decimal"}
      autoComplete="off"
      value={displayAmount(value)}
      onValue={(text) => onValue(cleanAmount(text, allowNegative))}
    />
  );
}

export function DateField(props: Omit<TextFieldProps, "type">) {
  return (
    <TextField {...props} type="date" className="min-h-[50px] cursor-pointer" />
  );
}

export function SelectField({
  label,
  error,
  hint,
  onValue,
  children,
  ...props
}: Shared &
  Omit<React.ComponentProps<"select">, "onChange" | "id"> & {
    onValue: (value: string) => void;
  }) {
  const { aria, noteId, border } = useField({ label, error, hint });
  return (
    <div>
      <div className="relative">
        <select
          {...props}
          {...aria}
          onChange={(e) => onValue(e.target.value)}
          className={`${control} ${border} pl-3 cursor-pointer`}
        >
          {children}
        </select>
        <label htmlFor={aria.id} className={labelBase}>
          {label}
        </label>
      </div>
      <Note id={noteId} error={error} hint={hint} />
    </div>
  );
}

export function TextAreaField({
  label,
  error,
  hint,
  onValue,
  ...props
}: Shared &
  Omit<React.ComponentProps<"textarea">, "onChange" | "id" | "placeholder"> & {
    onValue: (value: string) => void;
  }) {
  const { aria, noteId, border } = useField({ label, error, hint });
  return (
    <div>
      <div className="relative">
        <textarea
          {...props}
          {...aria}
          placeholder=" "
          onChange={(e) => onValue(e.target.value)}
          className={`${control} ${border} block`}
        />
        <label htmlFor={aria.id} className={`${labelBase} ${labelFloating}`}>
          {label}
        </label>
      </div>
      <Note id={noteId} error={error} hint={hint} />
    </div>
  );
}

const isOther = (category: string) => category.toLowerCase() === "other";

/** Splits a saved category into the dropdown choice and the custom text. */
export function splitCategory(category: string, options: string[]) {
  const known = options.includes(category) && !isOther(category);
  const other = options.find(isOther) ?? "Other";
  return {
    category: known ? category : other,
    customCategory: known ? "" : category,
  };
}

export const joinCategory = (category: string, customCategory: string) =>
  isOther(category) ? customCategory : category;

/** A dropdown that turns into a text box when "Other" is picked. */
export function CategoryField({
  options,
  value,
  custom,
  error,
  maxLength,
  onChange,
}: {
  options: string[];
  value: string;
  custom: string;
  error?: string;
  maxLength: number;
  onChange: (value: string, custom: string) => void;
}) {
  if (isOther(value)) {
    return (
      <TextField
        name="category"
        label="Your category"
        value={custom}
        error={error}
        maxLength={maxLength}
        onValue={(text) => onChange(value, text)}
        action={
          <button
            type="button"
            aria-label="Back to the category list"
            onClick={() => onChange(options[0], "")}
            className={inlineAction}
          >
            <TbX size={16} />
          </button>
        }
      />
    );
  }
  return (
    <SelectField
      name="category"
      label="Category"
      value={value}
      error={error}
      onValue={(next) => onChange(next, "")}
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option[0].toUpperCase() + option.slice(1)}
        </option>
      ))}
    </SelectField>
  );
}
