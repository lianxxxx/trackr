import DemoBar from "@/components/demo/DemoBar";
import type { LookName } from "@/lib/looks";
import Byahe from "./Byahe";
import Kalendaryo from "./Kalendaryo";
import Kwaderno from "./Kwaderno";
import Lalim from "./Lalim";
import type { View } from "./parts";

const VIEWS = { trackr: Lalim, kalendaryo: Kalendaryo, byahe: Byahe, kwaderno: Kwaderno };

export default function LookPage({ look, view }: { look: LookName; view: View }) {
  const Look = VIEWS[look];
  return (
    <>
      <DemoBar look={look} view={view} />
      <Look view={view} base={`/demo/${look}`} />
    </>
  );
}
