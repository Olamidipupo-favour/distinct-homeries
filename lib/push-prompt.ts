const DISMISS_KEY = "push_prompt_dismissed";

export function shouldShowNotificationPrompt(): boolean {
 if (typeof Notification === "undefined") return false;
 if (Notification.permission !== "default") return false;
 try {
 const t = Number(localStorage.getItem(DISMISS_KEY) ?? "0");
 if (Date.now() - t < 30 * 24 * 60 * 60 * 1000) return false;
 } catch {}
 return true;
}

export function dismissNotificationPrompt() {
 try {
 localStorage.setItem(DISMISS_KEY, String(Date.now()));
 } catch {}
}
