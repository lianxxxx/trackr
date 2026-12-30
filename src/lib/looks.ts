// The directions for v2. All but one go away once Lian picks.
export const LOOKS = [
  {
    name: "trackr",
    title: "Trackr",
    line: "Ang dating Trackr, may lalim na. Isang bar bawat araw hanggang sahod.",
  },
  {
    name: "kalendaryo",
    title: "Kalendaryo",
    line: "Ang kalendaryo sa dingding. Bilog ng ballpen ang araw ng sahod.",
  },
  {
    name: "byahe",
    title: "Byahe",
    line: "Signboard ng jeep. Biyahe mula ngayon hanggang sahod.",
  },
  {
    name: "kwaderno",
    title: "Kwaderno",
    line: "Listahan sa notebook. Kita ang kuwenta, at laging may bakanteng linya.",
  },
] as const;

export type LookName = (typeof LOOKS)[number]["name"];
