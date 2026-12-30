import { TbAlertCircle } from "react-icons/tb";

/** The message for the whole form, such as a failed save. */
export default function FormError({ message }: { message?: string }) {
  return (
    <div role="alert">
      {message && (
        <p className="flex items-start gap-2 rounded-xl bg-well px-3 py-2.5 text-sm text-bad">
          <TbAlertCircle size={18} className="shrink-0 mt-px" aria-hidden />
          {message}
        </p>
      )}
    </div>
  );
}
