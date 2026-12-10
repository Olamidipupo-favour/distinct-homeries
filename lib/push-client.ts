export interface PushPayload {
 title: string;
 body: string;
}

export function urlBase64ToUint8Array(base64: string): Uint8Array {
 const padding = "=".repeat((4 - (base64.length % 4)) % 4);
 const raw = atob(base64 + padding);
 return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export async function sendPush(userIds: string[], payload: PushPayload): Promise<void> {
 await fetch("/api/push", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ userIds, payload }),
 });
}

export async function subscribeToPush(): Promise<boolean> {
 if (typeof Notification === "undefined") return false;
 const perm = await Notification.requestPermission();
 if (perm !== "granted") return false;
 const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
 if (!key) return false;
 const reg = await navigator.serviceWorker.register("/sw.js");
 const push = (await reg.pushManager.subscribe({ user: { applicationServerKey: urlBase64ToUint8Array(key) } } as any)) as any;
 const res = await fetch("/api/push/subscribe", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ endpoint: push.endpoint, keys: push.options?.keys ?? push.keys }),
 });
 if (!res.ok) return false;
 return true;
}
