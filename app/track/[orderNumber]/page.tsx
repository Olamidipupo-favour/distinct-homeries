export const instant = false;

import TrackClient from "./track-client";

export default async function Page({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  return <TrackClient orderNumber={decodeURIComponent(orderNumber)} />;
}
