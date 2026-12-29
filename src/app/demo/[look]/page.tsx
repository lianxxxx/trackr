import LookPage from "@/components/looks/LookPage";
import { LOOKS, type LookName } from "@/lib/looks";

export const dynamicParams = false;
export const generateStaticParams = () => LOOKS.map(({ name }) => ({ look: name }));

export default async function Page({ params }: { params: Promise<{ look: string }> }) {
  const { look } = await params;
  return <LookPage look={look as LookName} view="home" />;
}
