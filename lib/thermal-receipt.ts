export interface ThermalLine {
 text: string;
 bold?: boolean;
}

// Structured receipt data used to build the ESC/POS template:
// header (name, address, phone) -> order # + date -> items -> totals -> footer (thank you, social)
export interface ThermalReceiptInput {
 location: { name: string; address: string | null; phone: string | null } | null;
 order_number: string;
 date: string;
 items: { quantity: number; name: string; amount: number }[];
 totals: { subtotal: number; tax: number; discount: number; total: number };
 footer: string;
}

export function buildThermalReceiptLines(input: ThermalReceiptInput): ThermalLine[] {
 const lines: ThermalLine[] = [];
 if (input.location) {
  lines.push({ text: input.location.name, bold: true });
  if (input.location.address) lines.push({ text: input.location.address });
  if (input.location.phone) lines.push({ text: input.location.phone });
 }
 lines.push({ text: `Order #${input.order_number}`, bold: true });
 lines.push({ text: input.date });
 for (const it of input.items) {
  lines.push({ text: `${it.quantity} x ${it.name} - ₦${it.amount.toFixed(2)}` });
 }
 lines.push({ text: `Subtotal: ₦${input.totals.subtotal.toFixed(2)}` });
 lines.push({ text: `Tax: ₦${input.totals.tax.toFixed(2)}` });
 lines.push({ text: `Discount: ₦${input.totals.discount.toFixed(2)}` });
 lines.push({ text: `Total: ₦${input.totals.total.toFixed(2)}` });
 lines.push({ text: input.footer, bold: true });
 return lines;
}

// ESC/POS command sequence for an 80mm thermal printer:
// Init: ESC @ | Center: ESC a 1 | Bold: ESC E 1 | Feed: LF | Cut: GS V 1
export function buildThermalCommands(lines: ThermalLine[]): string[] {
 const ESC = String.fromCharCode(27);
 const GS = String.fromCharCode(29);
 const cmds: string[] = [ESC + "@", ESC + "a1", ESC + "E1"];
 for (const l of lines) cmds.push(l.text);
 cmds.push(String.fromCharCode(10)); // LF
 cmds.push(GS + "V1"); // GS V 1
 return cmds;
}

// Best effort: POST the command stream to a print server at localhost:9100.
// WebUSB printing is not wired (no printer in this environment).
export async function printThermalReceipt(input: ThermalReceiptInput): Promise<boolean> {
 const cmds = buildThermalCommands(buildThermalReceiptLines(input));
 try {
  await fetch("http://localhost:9100", { method: "POST", body: cmds.join("\n") });
  return true;
 } catch {
  return false;
 }
}
