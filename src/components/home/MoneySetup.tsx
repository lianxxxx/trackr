"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";
import { TbCalendarDollar } from "react-icons/tb";
import Button from "@/components/ui/Button";
import {
  AmountField,
  CheckField,
  DateField,
  SelectField,
} from "@/components/ui/fields";
import FormError from "@/components/ui/FormError";
import FormModal from "@/components/ui/FormModal";
import { useStore } from "@/context/StoreContext";
import { useForm } from "@/hooks/useForm";
import { copy, WEEKDAYS } from "@/lib/copy";
import { todayISO } from "@/lib/dates";
import type { Setup } from "@/lib/home";
import { newId } from "@/lib/id";
import { rows, settings as settingsMap } from "@/lib/rows";
import type { PaySchedule } from "@/lib/schedule";
import { moneySetupSchema } from "@/lib/schemas";
import { card, focusRing } from "@/lib/styles";
import type { Account, MoneySettings } from "@/lib/types";

const t = copy.setup;
const KINDS = Object.keys(t.kinds) as PaySchedule["kind"][];

/** Offered to someone with no accounts yet. */
const STARTERS = [
  { name: t.names.Cash, type: "cash" },
  { name: t.names.GCash, type: "ewallet" },
  { name: t.names.Bangko, type: "bank" },
] as const;

interface Props {
  settings: MoneySettings | null;
  accounts: Account[];
}

function useMoneySetup({ settings, accounts }: Props, onSaved?: () => void) {
  const { store } = useStore();
  const queryClient = useQueryClient();
  const own = accounts.filter((a) => a.type !== "credit");
  // Kept for this form, so saving again after a lost connection adds nothing.
  const [newIds] = useState(() => STARTERS.map(newId));
  const tried = useRef(false);
  const s = settings?.schedule;

  const form = useForm({
    schema: moneySetupSchema,
    initial: {
      kind: s?.kind ?? ("twice-monthly" as PaySchedule["kind"]),
      day1: String(s?.kind === "monthly" ? s.day : s?.kind === "twice-monthly" ? s.days[0] : 15),
      day2: String(s?.kind === "twice-monthly" ? s.days[1] : 30),
      weekday: String(s?.kind === "weekly" ? s.weekday : 5),
      until: s?.kind === "until" ? s.date : "",
      setAside: settings?.setAside ? String(settings.setAside) : "",
      balances: Object.fromEntries(STARTERS.map(({ name }) => [name, ""])),
      picked: own.filter((a) => a.forSpending !== false).map((a) => a.id),
    },
    prepare: ({ setAside, balances, picked, ...schedule }) => ({
      schedule,
      setAside,
      balances: own.length === 0 ? balances : {},
      picked: own.length === 0 ? [] : picked,
    }),
    onSubmit: async ({ schedule, setAside, balances, picked }) => {
      await store.saveSettings(
        settingsMap.toRow({ schedule, setAside: setAside ?? 0 }),
      );
      // The try before this one may have saved some of these. Its answer can get
      // lost, so what is typed now wins.
      if (tried.current && own.length === 0) {
        await store.remove("accounts", newIds.filter((_, i) => balances[STARTERS[i].name] == null));
      }
      tried.current = true;
      const fresh = STARTERS.flatMap((starter, i) => {
        const balance = balances[starter.name];
        if (balance === null || balance === undefined) return [];
        return [rows.accounts.toRow({ ...starter, id: newIds[i], balance, forSpending: true })];
      });
      for (const row of fresh) {
        await store.insert("accounts", [row]).catch((error) => {
          if (error?.code !== "23505") throw error;
          return store.update("accounts", String(row.id), { balance: row.balance });
        });
      }
      for (const account of own) {
        const forSpending = picked.includes(account.id);
        if (forSpending === (account.forSpending !== false)) continue;
        await store.update("accounts", account.id, rows.accounts.toRow({ forSpending }));
      }
      await queryClient.invalidateQueries();
      onSaved?.();
    },
  });
  return { ...form, own };
}

type Form = ReturnType<typeof useMoneySetup>;

function PaydayFields({ values, errors, update }: Form) {
  const day = (name: "day1" | "day2", label: string) => (
    <SelectField
      name={name}
      label={label}
      value={values[name]}
      error={errors[name]}
      onValue={(value) => update({ [name]: value })}
    >
      {Array.from({ length: 31 }, (_, i) => String(i + 1)).map((d) => (
        <option key={d} value={d}>
          {d === "31" ? t.lastDay : d}
        </option>
      ))}
    </SelectField>
  );
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 text-lg font-semibold">{t.when}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {KINDS.map((kind) => (
          <label
            key={kind}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-well px-4 py-2 font-medium shadow-dent has-checked:bg-brand has-checked:text-white has-checked:shadow-key"
          >
            <input
              type="radio"
              name="kind"
              value={kind}
              checked={values.kind === kind}
              onChange={() => update({ kind })}
              className={`size-5 shrink-0 accent-brand checked:accent-white ${focusRing}`}
            />
            {t.kinds[kind]}
          </label>
        ))}
      </div>
      {values.kind === "twice-monthly" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {day("day1", t.day1)}
          {day("day2", t.day2)}
        </div>
      )}
      {values.kind === "monthly" && day("day1", t.day)}
      {values.kind === "weekly" && (
        <SelectField
          name="weekday"
          label={t.day}
          value={values.weekday}
          error={errors.weekday}
          onValue={(weekday) => update({ weekday })}
        >
          {WEEKDAYS.map((name, i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </SelectField>
      )}
      {values.kind === "until" && (
        <DateField
          name="until"
          label={t.until}
          min={todayISO()}
          value={values.until}
          error={errors.until}
          onValue={(until) => update({ until })}
        />
      )}
    </fieldset>
  );
}

function AccountFields({ values, errors, update, clearError, own }: Form) {
  const hintId = useId();
  const change = (next: Parameters<typeof update>[0], field = "accounts") => {
    clearError(field);
    clearError("accounts");
    update(next);
  };
  return (
    <fieldset className="grid gap-3" aria-describedby={hintId}>
      <legend className="text-lg font-semibold">
        {own.length === 0 ? t.money : t.pick}
      </legend>
      {own.length === 0 ? (
        <>
          <p id={hintId} className="text-soft">
            {t.moneyHint}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {STARTERS.map(({ name }) => (
              <AmountField
                key={name}
                name={name}
                label={`${name} (₱)`}
                value={values.balances[name] ?? ""}
                error={errors[name]}
                onValue={(raw) =>
                  change({ balances: { ...values.balances, [name]: raw } }, name)
                }
              />
            ))}
          </div>
        </>
      ) : (
        <div>
          {own.map((account) => (
            <CheckField
              key={account.id}
              label={account.name}
              checked={values.picked.includes(account.id)}
              onValue={(on) =>
                change({
                  picked: on
                    ? [...values.picked, account.id]
                    : values.picked.filter((id) => id !== account.id),
                })
              }
            />
          ))}
        </div>
      )}
      {/* Always there, so screen readers hear the message when it comes. */}
      <div className="-mt-3 not-has-[p]:h-0">
        <FormError message={errors.accounts} />
      </div>
    </fieldset>
  );
}

/** The two questions a new user answers before the number shows. */
export function MoneySetupCard({ reason, ...props }: Props & { reason: Setup["setup"] }) {
  const form = useMoneySetup(props);
  return (
    <div lang="fil" data-setup className="mx-auto max-w-2xl">
      <h1 className="font-serif text-4xl leading-tight text-balance">
        {t.title[reason]}
      </h1>
      <p className="mt-2 mb-6 text-lg text-soft">{t.intro[reason]}</p>
      <form
        noValidate
        onSubmit={form.handleSubmit}
        className={`${card} grid gap-6 p-5 sm:p-7`}
      >
        <PaydayFields {...form} />
        <AccountFields {...form} />
        <div className="grid">
          <FormError message={form.errors.form} />
          <Button type="submit" disabled={form.busy} className="min-h-12 text-base">
            {t.submit}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** The same questions later on, plus the savings to leave alone. */
export function MoneySetupModal({ onClose, ...props }: Props & { onClose: () => void }) {
  const form = useMoneySetup(props, onClose);
  return (
    <FormModal
      title={t.edit}
      description={t.editIntro}
      submitLabel={t.save}
      icon={<TbCalendarDollar size={20} />}
      busy={form.busy}
      error={form.errors.form}
      onClose={onClose}
      onSubmit={form.handleSubmit}
    >
      <PaydayFields {...form} />
      <AmountField
        name="setAside"
        label={`${t.setAside} (₱)`}
        hint={t.setAsideHint}
        value={form.values.setAside}
        error={form.errors.setAside}
        onValue={(setAside) => form.update({ setAside })}
      />
      <AccountFields {...form} />
    </FormModal>
  );
}
