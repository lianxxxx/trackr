import { TbAlertCircle } from "react-icons/tb";

/** The message for the whole form, such as a failed save. */
export default function FormError({ message }: { message?: string }) {
  return (
    <div role="alert">
      {message && (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-sm text-red-600 dark:text-red-300">
          <TbAlertCircle size={18} className="shrink-0 mt-px" aria-hidden />
          {message}
        </p>
      )}
    </div>
  );
}
