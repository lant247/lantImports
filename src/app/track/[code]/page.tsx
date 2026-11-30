import TrackOrder from "@/components/track_order";

export const instant = false;

export default async function TrackPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <TrackOrder code={code} />;
}
