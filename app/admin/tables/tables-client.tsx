"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input, Select } from "@/components/ui";
import { EmptyState } from "@/components/empty-state";
import { NavIcon } from "@/app/admin/nav-icons";
import { toast } from "@/lib/toast";
import QRCode from "qrcode";
import { Pagination, paginate, pageCount } from "@/components/pagination";

type Location = { id: string; code: string; name: string };
type Table = { id: string; name: string; location_id: string };

export function TablesAdmin({ locations }: { locations: Location[] }) {
  const [name, setName] = useState("");
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [locCodes, setLocCodes] = useState<Record<string, string>>({});
  const [tables, setTables] = useState<Table[]>([]);
  const [qrData, setQrData] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [savingLoc, setSavingLoc] = useState<string | null>(null);
  const PER_PAGE = 9;
  const totalPages = pageCount(tables.length, PER_PAGE);
  const safePage = Math.min(page, totalPages);
  const pageRows = paginate(tables, safePage, PER_PAGE);

  async function load() {
    const supabase = createClient();
    const locCookie = document.cookie.split("; ").find((c) => c.startsWith("dh_location="))?.split("=")[1] ?? "";
    const locationId = decodeURIComponent(locCookie);
    let q = supabase.from("restaurant_tables").select("id,name,location_id").order("created_at");
    if (locationId) q = q.eq("location_id", locationId);
    const { data, error } = await q;
    if (error) { toast(error.message); return; }
    setTables((data ?? []) as Table[]);
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { const m: Record<string, string> = {}; locations.forEach((l) => { m[l.id] = l.code; }); setLocCodes(m); }, [locations]);
  useEffect(() => { tables.forEach((t) => { void generateQr(t); }); }, [tables]);

  function locName(id: string) { return locations.find((l) => l.id === id)?.name ?? "Unknown location"; }
  function locCode(id: string) { return locCodes[id] ?? locations.find((l) => l.id === id)?.code ?? ""; }

  async function addTable(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !locationId) return;
    const supabase = createClient();
    const { data, error } = await supabase
      .from("restaurant_tables")
      .insert({ name: name.trim(), location_id: locationId })
      .select("id,name,location_id")
      .single();
    if (error) { toast(error.message); return; }
    if (data) setTables((t) => [...t, data as Table]);
    setName("");
    toast("Table created.");
  }

  async function generateQr(table: Table) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/qr/${table.location_id}/${table.id}`;
    const dataUrl = await QRCode.toDataURL(url, { width: 320, margin: 2 });
    setQrData((prev) => ({ ...prev, [table.id]: dataUrl }));
    return dataUrl;
  }

  async function saveCode(loc: Location) {
    setSavingLoc(loc.id);
    const supabase = createClient();
    const { error } = await supabase.from("locations").update({ code: locCodes[loc.id] }).eq("id", loc.id);
    setSavingLoc(null);
    if (error) { toast(error.message); return; }
    toast("Location code updated.");
  }

  async function downloadQr(table: Table) {
    const dataUrl = qrData[table.id] ?? (await generateQr(table));
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${table.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-qr.png`;
    a.click();
  }

  async function copyLink(table: Table) {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/qr/${table.location_id}/${table.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("QR link copied.");
    } catch {
      toast("Could not copy link.");
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-muted-foreground">Tables</p><p className="mt-1 text-2xl font-semibold text-foreground">{tables.length}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Locations</p><p className="mt-1 text-2xl font-semibold text-foreground">{locations.length}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">QR codes</p><p className="mt-1 text-2xl font-semibold text-foreground">{Object.keys(qrData).length}</p><p className="mt-1 text-xs text-muted-foreground">Generated for table links</p></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card className="p-5">
          <h2 className="text-lg font-semibold">Add a table</h2>
          <p className="mt-1 text-sm text-muted-foreground">Create a table and we’ll generate its QR code.</p>
          <form onSubmit={addTable} className="mt-4 space-y-4">
            <Input label="Table name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Table 1" required />
            <Select label="Location" value={locationId} onChange={(e) => setLocationId(e.target.value)} required>
              <option value="">Select location</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </Select>
            <Button type="submit">Add table</Button>
          </form>
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold">Location codes</h2>
          <p className="mt-1 text-sm text-muted-foreground">Short codes used in table/order references.</p>
          <div className="mt-4 space-y-4">
            {locations.map((l) => (
              <div key={l.id} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <p className="mb-2 text-sm text-foreground">{l.name}</p>
                  <Input label="Code" value={locCodes[l.id] ?? l.code} onChange={(e) => setLocCodes({ ...locCodes, [l.id]: e.target.value.toUpperCase() })} />
                </div>
                <Button size="sm" variant="secondary" onClick={() => saveCode(l)} disabled={savingLoc === l.id}>{savingLoc === l.id ? "Saving..." : "Save"}</Button>
              </div>
            ))}
            {locations.length === 0 ? <EmptyState icon={<NavIcon name="table" />} title="No locations" description="Add a location before creating tables." /> : null}
          </div>
        </Card>
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">All tables</h2>
          <p className="text-sm text-muted-foreground">{tables.length} total</p>
        </div>
        {tables.length === 0 ? (
          <div className="mt-4"><EmptyState icon={<NavIcon name="table" />} title="No tables yet" description="Add your first table to generate a QR code for dine-in ordering." /></div>
        ) : (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {pageRows.map((t) => (
                <Card key={t.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-medium text-foreground">{t.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{locName(t.location_id)}</p>
                      {locCode(t.location_id) ? <p className="mt-1 text-xs text-muted-foreground">Code: {locCode(t.location_id)}</p> : null}
                    </div>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">QR</span>
                  </div>
                  <div className="mt-4 flex items-center justify-center rounded-xl bg-background p-3">
                    {qrData[t.id] ? <img src={qrData[t.id]} alt={`QR code for ${t.name}`} width={160} height={160} className="rounded-md" /> : <p className="py-12 text-xs text-muted-foreground">Generating…</p>}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => downloadQr(t)}>Download PNG</Button>
                    <Button size="sm" variant="ghost" onClick={() => copyLink(t)}>Copy link</Button>
                  </div>
                </Card>
              ))}
            </div>
            <Pagination page={safePage} totalPages={totalPages} onPage={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
