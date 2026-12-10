import { cookies } from "next/headers";

export async function getSelectedLocationId(): Promise<string | null> {
  try {
    const c = await cookies();
    const v = c.get("dh_location")?.value?.trim();
    return v ? v : null;
  } catch {
    return null;
  }
}
