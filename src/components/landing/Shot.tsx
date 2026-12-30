import Image, { type StaticImageData } from "next/image";

/**
 * A picture of the app in a plain device frame, in the same theme as the page.
 * The hidden one is never downloaded.
 */
export default function Shot({
  light,
  dark,
  alt,
  kind,
  sizes,
  className = "",
}: {
  light: StaticImageData;
  dark: StaticImageData;
  alt: string;
  kind: "phone" | "laptop";
  sizes: string;
  className?: string;
}) {
  const frame =
    kind === "phone"
      ? "rounded-[14%/6.5%] border-6 sm:border-8"
      : "rounded-xl border-6 sm:rounded-2xl sm:border-10";
  return (
    <div
      className={`overflow-hidden border-[#0f172a] bg-[#0f172a] dark:border-[#34435f] shadow-[0_1.5px_0_#64748b,0_5px_0_#020617,0_22px_30px_-12px_var(--cast)] ${frame} ${className}`}
    >
      <Image src={light} alt={alt} sizes={sizes} className="h-auto w-full dark:hidden" />
      <Image src={dark} alt={alt} sizes={sizes} className="hidden h-auto w-full dark:block" />
    </div>
  );
}
