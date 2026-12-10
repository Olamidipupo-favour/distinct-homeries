import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  Cancel01Icon,
  Clock01Icon,
  CreditCardIcon,
  Delete02Icon,
  Download04Icon,
  Edit02Icon,
  EyeIcon,
  FilterIcon,
  Home01Icon,
  LockIcon,
  Menu01Icon,
  MinusSignIcon,
  PackageIcon,
  PackageReceiveIcon,
  PlusSignIcon,
  QrCode01Icon,
  Search01Icon,
  Settings01Icon,
  ShoppingCart01Icon,
  Store01Icon,
  Tick02Icon,
  Upload04Icon,
  UserIcon,
  WifiDisconnected01Icon,
} from "hugeicons-react";
import {
  Button,
  Card,
  Checkbox,
  Input,
  Radio,
  Select,
  StatusBadge,
  STATUS_OPTIONS,
  Tabs,
  Textarea,
  Toggle,
} from "@/components/ui";

const colors = [
  { name: "--background", value: "#FBF6F1" },
  { name: "--card", value: "#FFFDFC" },
  { name: "--muted", value: "#F2EAE2" },
  { name: "--border", value: "#E4D8CB" },
  { name: "--foreground", value: "#2A1E16" },
  { name: "--brand", value: "#B45309" },
  { name: "--brand-hover", value: "#9A4708" },
  { name: "--brand-active", value: "#7C3A07" },
  { name: "--accent", value: "#D97706" },
  { name: "--muted-foreground", value: "#6E5F53" },
];

const typeScale = [
  { label: "H1 / 32px / 400", size: "text-[32px]", weight: "font-normal", sample: "Nigerian dishes, served fast." },
  { label: "H1 / 32px / 500", size: "text-[32px]", weight: "font-medium", sample: "Nigerian dishes, served fast." },
  { label: "H2 / 24px / 400", size: "text-[24px]", weight: "font-normal", sample: "Order from your table" },
  { label: "H2 / 24px / 500", size: "text-[24px]", weight: "font-medium", sample: "Order from your table" },
  { label: "H3 / 20px / 400", size: "text-[20px]", weight: "font-normal", sample: "Live order tracking" },
  { label: "H3 / 20px / 500", size: "text-[20px]", weight: "font-medium", sample: "Live order tracking" },
  { label: "Body / 16px / 400", size: "text-[16px]", weight: "font-normal", sample: "Built for busy university days." },
  { label: "Body / 16px / 500", size: "text-[16px]", weight: "font-medium", sample: "Built for busy university days." },
  { label: "Small / 14px / 400", size: "text-[14px]", weight: "font-normal", sample: "Scan the table code to start." },
  { label: "Small / 14px / 500", size: "text-[14px]", weight: "font-medium", sample: "Scan the table code to start." },
  { label: "Caption / 12px / 400", size: "text-[12px]", weight: "font-normal", sample: "Order #1042 · Jollof Rice" },
  { label: "Caption / 12px / 500", size: "text-[12px]", weight: "font-medium", sample: "Order #1042 · Jollof Rice" },
];

const spacing = [4, 8, 12, 16, 24, 32, 48, 64];
const radii = [
  { label: "0 (sharp)", value: "rounded-none" },
  { label: "4px", value: "rounded-[4px]" },
  { label: "8px", value: "rounded-lg" },
  { label: "12px", value: "rounded-xl" },
  { label: "9999 (full)", value: "rounded-full" },
];

const icons = [
  { name: "home", Icon: Home01Icon },
  { name: "menu", Icon: Menu01Icon },
  { name: "cart", Icon: ShoppingCart01Icon },
  { name: "order", Icon: PackageIcon },
  { name: "user", Icon: UserIcon },
  { name: "settings", Icon: Settings01Icon },
  { name: "search", Icon: Search01Icon },
  { name: "filter", Icon: FilterIcon },
  { name: "plus", Icon: PlusSignIcon },
  { name: "minus", Icon: MinusSignIcon },
  { name: "check", Icon: Tick02Icon },
  { name: "x", Icon: Cancel01Icon },
  { name: "arrow-left", Icon: ArrowLeft02Icon },
  { name: "arrow-right", Icon: ArrowRight02Icon },
  { name: "download", Icon: Download04Icon },
  { name: "upload", Icon: Upload04Icon },
  { name: "edit", Icon: Edit02Icon },
  { name: "delete", Icon: Delete02Icon },
  { name: "eye", Icon: EyeIcon },
  { name: "lock", Icon: LockIcon },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-6">
      <h2 className="text-[24px] font-normal text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-16 px-6 py-12">
      <header className="space-y-3">
        <p className="text-sm text-muted-foreground">Distinct Homeries</p>
        <h1 className="text-[32px] font-normal text-foreground">Design system</h1>
        <p className="max-w-2xl text-[16px] text-muted-foreground">
          Tokens and base components. No raw hex in components; use the CSS variables.
        </p>
      </header>

      <Section title="1. Colour tokens">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {colors.map((c) => (
            <div key={c.name} className="space-y-2">
              <div className="h-20 rounded-lg border border-border" style={{ backgroundColor: c.value }} />
              <p className="text-sm text-foreground">{c.name}</p>
              <p className="text-xs text-muted-foreground">{c.value}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="2. Typography">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Headings: Aspekta (CDN). Body: DM Sans (next/font).</p>
          <p className="text-sm text-muted-foreground">Weights: 400 (regular) and 500 (medium) only.</p>
        </div>
        <div className="space-y-4">
          {typeScale.map((t) => (
            <div key={t.label} className="border-b border-border pb-3">
              <p className="mb-1 text-xs text-muted-foreground">{t.label}</p>
              <p className={`${t.size} ${t.weight} text-foreground`}>{t.sample}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="3. Spacing & radius">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Spacing scale (px)</p>
          <div className="flex flex-wrap items-end gap-4">
            {spacing.map((s) => (
              <div key={s} className="flex flex-col items-center gap-2">
                <div className="bg-brand" style={{ width: s, height: s }} />
                <span className="text-xs text-muted-foreground">{s}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Radius (rounded buttons use 9999; sharp buttons use 0)</p>
          <div className="flex flex-wrap gap-4">
            {radii.map((r) => (
              <div key={r.label} className="flex flex-col items-center gap-2">
                <div className={`h-16 w-16 border border-brand bg-card ${r.value}`} />
                <span className="text-xs text-muted-foreground">{r.label}</span>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="4. Buttons">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="primary" icon={<ArrowRight02Icon size={16} />}>Primary</Button>
            <Button variant="secondary" icon={<ArrowRight02Icon size={16} />}>Secondary</Button>
            <Button variant="ghost" icon={<ArrowRight02Icon size={16} />}>Ghost</Button>
            <Button variant="sharp" icon={<ArrowRight02Icon size={16} />}>Sharp</Button>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button size="sm" icon={<PlusSignIcon size={14} />}>Small</Button>
            <Button size="md" icon={<PlusSignIcon size={16} />}>Medium</Button>
            <Button size="lg" icon={<PlusSignIcon size={18} />}>Large</Button>
          </div>
          <p className="text-sm text-muted-foreground">Icon slides on hover. No hover shadow.</p>
        </div>
      </Section>

      <Section title="5. Inputs">
        <div className="grid max-w-3xl gap-4 md:grid-cols-2">
          <Input label="Text input" placeholder="Order name" />
          <Select label="Select" defaultValue="">
            <option value="" disabled>Select a location</option>
            <option value="main">Main campus</option>
            <option value="north">North gate</option>
          </Select>
          <div className="md:col-span-2">
            <Textarea label="Textarea" placeholder="Add a note for the kitchen" />
          </div>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Checkbox</p>
            <Checkbox label="Extra pepper" />
            <Checkbox label="Pack to go" defaultChecked />
          </div>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Radio</p>
            <Radio name="pay" label="Cash" defaultChecked />
            <Radio name="pay" label="Card" />
          </div>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Toggle</p>
            <Toggle label="Available today" defaultChecked />
          </div>
        </div>
      </Section>

      <Section title="6. Tabs">
        <div className="max-w-xl">
          <Tabs
            tabs={[
              { id: "orders", label: "Orders" },
              { id: "menu", label: "Menu" },
              { id: "inventory", label: "Inventory" },
            ]}
            defaultTab="orders"
          />
        </div>
      </Section>

      <Section title="7. Status badges">
        <div className="flex flex-wrap gap-6">
          {STATUS_OPTIONS.map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </Section>

      <Section title="8. Cards">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-sm text-muted-foreground">Order #1042</p>
            <p className="mt-2 text-[20px] text-foreground">Jollof Rice</p>
            <p className="mt-2 text-sm text-muted-foreground">Placed 2 min ago</p>
          </Card>
          <Card>
            <p className="text-sm text-muted-foreground">Order #1043</p>
            <p className="mt-2 text-[20px] text-foreground">Fried Rice</p>
            <p className="mt-2 text-sm text-muted-foreground">In preparation</p>
          </Card>
          <Card>
            <p className="text-sm text-muted-foreground">Order #1044</p>
            <p className="mt-2 text-[20px] text-foreground">Stir-fry Spaghetti</p>
            <p className="mt-2 text-sm text-muted-foreground">Ready for pickup</p>
          </Card>
        </div>
      </Section>

      <Section title="9. Icons">
        <p className="text-sm text-muted-foreground">Hugeicons (rounded). Icon corner style matches button radius.</p>
        <div className="grid grid-cols-4 gap-4 sm:grid-cols-5 md:grid-cols-10">
          {icons.map(({ name, Icon }) => (
            <div key={name} className="flex flex-col items-center gap-2 rounded-lg border border-border bg-card p-3">
              <Icon size={20} color="var(--foreground)" />
              <span className="text-[10px] text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2"><QrCode01Icon size={16} color="var(--brand)" /> QR ordering</span>
          <span className="inline-flex items-center gap-2"><Clock01Icon size={16} color="var(--brand)" /> Live tracking</span>
          <span className="inline-flex items-center gap-2"><PackageReceiveIcon size={16} color="var(--brand)" /> Fast pickup</span>
          <span className="inline-flex items-center gap-2"><CreditCardIcon size={16} color="var(--brand)" /> Cashless pay</span>
          <span className="inline-flex items-center gap-2"><Store01Icon size={16} color="var(--brand)" /> Inventory</span>
          <span className="inline-flex items-center gap-2"><WifiDisconnected01Icon size={16} color="var(--brand)" /> Offline</span>
        </div>
      </Section>
    </main>
  );
}
