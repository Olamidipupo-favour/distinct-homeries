export const instant = false;

import QrOrderClient from "./qr-order-client";

export default async function Page({ params }: { params: Promise<{ locationId: string; tableId: string }> }) {
  const { locationId, tableId } = await params;
  return <QrOrderClient locationId={locationId} tableId={tableId} />;
}
