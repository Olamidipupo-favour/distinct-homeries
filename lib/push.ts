import { sendNotification, setVapidDetails } from "web-push";
import { createClient } from "@/lib/supabase/server";

setVapidDetails(
 "mailto:distinct@homeries.example",
 process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
 process.env.VAPID_PRIVATE_KEY ?? "",
);

export interface PushPayload {
 title: string;
 body: string;
}

// Send a push to every subscription of the given user ids.
export async function sendPush(userIds: string[], payload: PushPayload): Promise<void> {
 if (userIds.length === 0) return;
 const supabase = await createClient();
 const { data: subs } = await supabase
  .from("push_subscriptions")
  .select("endpoint")
  .in("user_id", userIds);
 for (const s of subs ?? []) {
  try {
   await sendNotification(s.endpoint, JSON.stringify(payload));
  } catch {
   // invalid/unreachable subscription: drop it
  }
 }
}

// Send a push to all subscriptions of a single user.
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
 await sendPush([userId], payload);
}
