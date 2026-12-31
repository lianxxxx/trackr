"use client";

import { useEffect, useId, useRef, useState } from "react";
import { TbEye, TbEyeOff, TbX } from "react-icons/tb";
import { useCopy } from "@/hooks/useCopy";
import { cleanAmount, displayAmount } from "@/lib/money";
import { focusRing } from "@/lib/styles";

const control =
  "peer w-full rounded-xl border bg-field px-4 pt-5 pb-2 text-base text-ink outline-link outline-offset-0 focus-visible:outline-2 disabled:opacity-60";
const normalBorder = "border-rule";
const errorBorder = "border-bad";
const labelBase =
  "absolute left-4 top-1.5 text-xs text-soft pointer-events-none transition-all";
// Sits inside an empty box, moves up when it has focus or a value.
const labelFloating =
  "peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1.5 peer-focus:text-xs peer-focus:text-link";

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
      className={`mt-1 px-1 text-xs ${error ? "text-bad" : "text-soft"}`}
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

const inlineAction = `absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-soft hover:text-ink transition-colors cursor-pointer ${focusRing}`;

export function PasswordField(props: Omit<TextFieldProps, "action" | "type">) {
  const copy = useCopy();
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      action={
        <button
          type="button"
          aria-label={visible ? copy.ui.hidePassword : copy.ui.showPassword}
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
  const copy = useCopy();
  if (isOther(value)) {
    return (
      <TextField
        name="category"
        label={copy.ui.ownCategory}
        value={custom}
        error={error}
        maxLength={maxLength}
        onValue={(text) => onChange(value, text)}
        action={
          <button
            type="button"
            aria-label={copy.ui.backToList}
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
      label={copy.ui.category}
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

export function CheckField({
  label,
  hint,
  onValue,
  ...props
}: { label: string; hint?: string; onValue: (checked: boolean) => void } & Omit<
  React.ComponentProps<"input">,
  "type" | "onChange"
>) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 hover:bg-well/50">
      <input
        {...props}
        type="checkbox"
        onChange={(e) => onValue(e.target.checked)}
        className={`size-6 shrink-0 cursor-pointer accent-brand ${focusRing}`}
      />
      <span className="min-w-0">
        <span className="block font-medium wrap-anywhere">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
    </label>
  );
}

/** Picks one of the user's accounts. An empty value is no account. */
export function AccountField({
  accounts,
  none,
  value,
  onValue,
  ...props
}: Shared & {
  name: string;
  accounts: { id: string; name: string }[];
  /** The words for having no account picked. */
  none: string;
  value: string;
  onValue: (id: string) => void;
}) {
  return (
    <SelectField {...props} value={value} onValue={onValue}>
      <option value="">{none}</option>
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </SelectField>
  );
}

/** A few choices as big buttons, one picked at a time. */
export function ChoiceField<T extends string>({
  name,
  label,
  options,
  value,
  onValue,
}: {
  name: string;
  label: string;
  options: Record<T, string>;
  value: T;
  onValue: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-semibold">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {(Object.entries(options) as [T, string][]).map(([key, text]) => (
          <label
            key={key}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-rule bg-field px-4 py-2 font-medium has-checked:border-link has-checked:bg-tint"
          >
            <input
              type="radio"
              name={name}
              value={key}
              checked={value === key}
              onChange={() => onValue(key)}
              className={`size-5 shrink-0 accent-brand ${focusRing}`}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
