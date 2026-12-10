import { QrMenu } from "./qr-menu-client";

export default function QrPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-12 text-foreground">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm text-muted-foreground">Distinct Homeries</p>
        <h1 className="mt-3 text-[32px] font-normal">Menu</h1>
        <p className="mt-2 text-sm text-muted-foreground">Live menu — updates automatically.</p>
        <QrMenu />
      </div>
    </main>
  );
}
