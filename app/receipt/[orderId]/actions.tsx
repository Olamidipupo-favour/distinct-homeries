"use client";

import { Button } from "@/components/ui";
import { printThermalReceipt, type ThermalReceiptInput } from "@/lib/thermal-receipt";

type Props = {
  orderId: string;
  showThermal: boolean;
  thermalInput: ThermalReceiptInput;
};

export function ReceiptActions({ orderId, showThermal, thermalInput }: Props) {
  return (
    <div className="mt-6 flex gap-2">
      <Button onClick={() => window.print()}>Print</Button>
      <Button variant="secondary" onClick={async () => {
        const res = await fetch("/api/receipt/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
        if (!res.ok) window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Email receipt not available (Resend not configured)." } }));
      }}>Email receipt</Button>
      {showThermal ? (
        <Button variant="secondary" onClick={async () => {
          const ok = await printThermalReceipt(thermalInput);
          if (ok) window.dispatchEvent(new CustomEvent("app-toast", { detail: { message: "Thermal receipt sent to printer." } }));
        }}>Print thermal (ESC/POS)</Button>
      ) : null}
    </div>
  );
}
