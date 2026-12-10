export const instant = false;

import Link from "next/link";
import { Suspense } from "react";
import {
HeartCheckIcon,
ArrowRight02Icon,
  Clock01Icon,
  CreditCardIcon,
  Location01Icon,
  Restaurant01Icon,
  PackageReceiveIcon,
} from "hugeicons-react";
import { Button, Card } from "@/components/ui";
import { CopyrightYear } from "@/components/ui/copyright-year";
import { Reveal } from "@/components/ui/reveal";

const reasons = [
  {
    title: "Less waiting",
    text: "Order from your table and get notified when your food is ready. No long queue, no guessing.",
  },
  {
    title: "Ready when you are",
    text: "We keep service moving during busy campus hours, so your break actually feels like a break.",
  },
  {
    title: "Easy pickup",
    text: "Your name and order number make pickup simple — the right meal, handed to the right person.",
  },
];

const highlights = [
  { icon: Restaurant01Icon, title: "Fresh Nigerian meals", text: "Jollof, fried rice, soups, swallow, and small chops — made for real campus hunger." },
  { icon: Clock01Icon, title: "Faster service", text: "Order in seconds and track your food so you spend less time waiting." },
  { icon: PackageReceiveIcon, title: "Quick pickup", text: "Grab your meal when it's ready and get back to your day." },
  { icon: CreditCardIcon, title: "Pay your way", text: "Pay with cash, card, or mobile money." },
  { icon: Location01Icon, title: "Right on campus", text: "Close to where you are, built around busy lecture schedules." },
  { icon: ArrowRight02Icon, title: "Simple to order", text: "Scan your table code, pick your meal, and place your order in a few taps." },
];

const picks = [
  {
    name: "Jollof Rice",
    note: "Smoky party-style jollof, served your way",
    price: "From ₦1,500",
    image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=900&q=80&auto=format&fit=crop",
    alt: "Jollof rice with chicken",
  },
  {
    name: "Fried Rice",
    note: "Colourful fried rice with veggies",
    price: "From ₦1,500",
    image: "https://images.unsplash.com/photo-1596560548464-f010549b84d7?w=900&q=80&auto=format&fit=crop",
    alt: "Fried rice served on a plate",
  },
  {
    name: "Egusi & Swallow",
    note: "Rich egusi with pounded yam or your choice",
    price: "From ₦2,000",
    image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&q=80&auto=format&fit=crop",
    alt: "Nigerian meal served with sides",
  },
  {
    name: "Sides & Proteins",
    note: "Coleslaw, chicken, plantain, and more",
    price: "Add to any order",
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=900&q=80&auto=format&fit=crop",
    alt: "Tasty sides and extras",
  },
];

const faqs = [
  {
    q: "How do I order?",
    a: "Scan the QR code on your table, choose your meal, and place your order. You can also order at the counter.",
  },
  {
    q: "How will I know when my food is ready?",
    a: "Your order status updates as it moves from accepted to preparing to ready. When it’s ready, pick it up with your order number and name.",
  },
  {
    q: "What can I pay with?",
    a: "You can pay with cash, card, or mobile money.",
  },
  {
    q: "Do I need to create an account?",
    a: "No. You can order as a guest. Creating an account is optional if you want to see past orders.",
  },
  {
    q: "Where are you located?",
    a: "We’re on university campus in Nigeria, close to where students move between classes.",
  },
  {
    q: "Can I order when it’s busy?",
    a: "Yes. The system is built for busy lunch hours so orders keep moving and wait times stay low.",
  },
];

export default async function MarketingPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <main className="overflow-x-hidden bg-background text-foreground">
      <header className="fixed top-0 left-0 right-0 z-30 px-4 pt-3 sm:px-6 sm:pt-4">
        <div
          className="relative mx-auto flex max-w-6xl flex-col items-start gap-3 overflow-hidden rounded-[22px] border border-white/60 bg-[linear-gradient(135deg,rgba(255,253,250,0.72),rgba(255,253,250,0.38)_45%,rgba(255,244,232,0.56))] px-4 py-3 text-sm text-muted-foreground shadow-[0_14px_40px_rgba(42,30,22,0.10),inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(255,255,255,0.35)] sm:flex-row sm:items-center sm:justify-between sm:px-5"
          style={{ backdropFilter: "blur(18px) saturate(180%) contrast(115%) brightness(1.04)", WebkitBackdropFilter: "blur(18px) saturate(180%) contrast(115%) brightness(1.04)" }}
        >
          <div className="pointer-events-none absolute inset-0 rounded-[22px] bg-[linear-gradient(180deg,rgba(255,255,255,0.55),rgba(255,255,255,0)_38%,rgba(255,255,255,0.12))]" aria-hidden="true" />
          <a href="#" className="relative inline-flex items-center gap-3">
            <img src="/dh.jpg" alt="Distinct Homeries logo" width={40} height={40} className="h-10 w-10 rounded-full object-cover" />
            <span className="font-heading text-lg text-foreground">Distinct Homeries</span>
          </a>
<nav className="relative flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Primary">
<a href="#food" className="py-1 transition-colors duration-150 hover:text-foreground">Our food</a>
<a href="#picks" className="py-1 transition-colors duration-150 hover:text-foreground">Popular picks</a>
<a href="#faq" className="py-1 transition-colors duration-150 hover:text-foreground">FAQ</a>
{user ? (
  <Link href="/dashboard" className="py-1 transition-colors duration-150 hover:text-foreground">Dashboard</Link>
) : (
  <Link href="/login" className="py-1 transition-colors duration-150 hover:text-foreground">Login</Link>
)}
</nav>
        </div>
      </header>

      {/* 1. Hero */}
      <section className="border-b border-border px-6 pt-28 pb-0 sm:pt-32">
        <div className="mx-auto flex max-w-6xl flex-col items-center text-center">

          <Reveal>
            <h1 className="max-w-4xl text-balance text-[36px] leading-[1.08] font-normal tracking-tight sm:text-[52px] md:text-[64px]">
              Good Nigerian food,
              <br />
              <span className="text-brand">without the long wait.</span>
            </h1>
          </Reveal>
          <Reveal delay={100} className="w-full">
            <p className="mx-auto mt-6 max-w-xl text-pretty text-[16px] leading-7 text-muted-foreground sm:text-[17px] sm:leading-8">
              Fresh meals made for busy campus days. Order from your table, know when it&apos;s ready, and pick up fast.
            </p>
          </Reveal>
          <Reveal delay={200}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:mt-9">
              <a href="#picks" className="inline-flex">
                <Button icon={<ArrowRight02Icon size={16} />}>See popular picks</Button>
              </a>
              <a href="#food" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground">
                What we serve
                <ArrowRight02Icon size={14} />
              </a>
            </div>
          </Reveal>

          <Reveal delay={150} className="mt-12 w-full max-w-5xl sm:mt-14">
            <div className="relative mx-auto min-h-64 w-full overflow-hidden rounded-t-[16px] border border-b-0 border-border bg-card sm:h-[28rem]">
              <img
                src="https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=1600&q=80&auto=format&fit=crop"
                alt="Nigerian jollof rice served in a bowl"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-black/20" />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-black/35" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-4 px-4 pb-4 sm:px-6 sm:pb-6">
                <div className="hidden h-32 w-44 overflow-hidden rounded-t-xl border border-b-0 border-border bg-muted sm:block sm:h-40 sm:w-60">
                  <img
                    src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80&auto=format&fit=crop"
                    alt="Food spread on a table"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover opacity-85"
                  />
                </div>
                <div className="h-44 w-full max-w-[15rem] rounded-t-xl border border-b-0 border-border bg-background/95 sm:h-56 sm:max-w-none sm:w-80">
                  <div className="p-4 text-left sm:p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">Your order</p>
                      <p className="text-xs text-brand">Ready soon</p>
                    </div>
                    <p className="mt-3 text-base font-medium text-foreground">Jollof Rice + Chicken</p>
                    <p className="mt-1 text-xs text-muted-foreground">Fresh, hot, and packed for pickup</p>
                    <div className="mt-4 inline-flex rounded-full border border-brand/40 bg-brand/10 px-3 py-1 text-xs text-brand">Preparing</div>
                    <div className="mt-5 space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Accepted</span>
                        <span className="text-brand">In prep</span>
                        <span>Ready</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted">
                        <div className="h-1.5 w-2/3 rounded-full bg-brand" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="hidden h-28 w-40 overflow-hidden rounded-t-xl border border-b-0 border-border bg-muted md:block md:h-36 md:w-52">
                  <img
                    src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80&auto=format&fit=crop"
                    alt="Fresh meal ready to serve"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover opacity-85"
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2. Why */}
      <section className="border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-end md:gap-10">
            <Reveal>
              <div>
                <p className="mb-3 text-sm text-brand">Why Distinct Homeries</p>
                <h2 className="max-w-xl text-balance text-[32px] font-normal leading-tight sm:text-[44px]">
                  Great food.
                  <br />
                  Less time waiting.
                </h2>
                <p className="mt-5 max-w-md text-[16px] leading-7 text-muted-foreground">
                  We make campus meals simple: tasty Nigerian dishes, quick service, and pickup that doesn&apos;t eat into your break.
                </p>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <div className="overflow-hidden rounded-[16px] border border-border bg-card">
                <img
                  src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=80&auto=format&fit=crop"
                  alt="Grilled food prepared and ready to serve"
                  loading="lazy"
                  decoding="async"
                  className="h-52 w-full object-cover opacity-90 sm:h-72"
                />
              </div>
            </Reveal>
          </div>
          <div className="mt-10 grid gap-8 sm:mt-12 md:grid-cols-3">
            {reasons.map((p, i) => (
              <Reveal key={p.title} delay={i * 100}>
                <div className="border-t border-border pt-5">
                  <p className="mb-3 text-xs text-brand">0{i + 1}</p>
                  <h3 className="text-[20px] font-normal text-foreground">{p.title}</h3>
                  <p className="mt-3 text-[16px] leading-7 text-muted-foreground">{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Food / highlights */}
      <section id="food" className="border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="mb-3 text-sm text-brand">What we serve</p>
            <h2 className="max-w-xl text-balance text-[32px] font-normal leading-tight sm:text-[40px]">
              Real Nigerian meals,
              <br />
              made for campus life.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {highlights.map((f, i) => {
              const Icon = f.icon;
              return (
                <Reveal key={f.title} delay={i * 80}>
                  <Card className="group h-full p-6 transition-colors duration-150 hover:border-brand/40">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-brand/30 bg-brand/10 text-brand">
                      <Icon size={20} />
                    </div>
                    <h3 className="mt-5 text-[20px] font-normal text-foreground">{f.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{f.text}</p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Popular picks */}
      <section id="picks" className="border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <p className="mb-3 text-sm text-brand">Popular picks</p>
            <h2 className="max-w-xl text-balance text-[32px] font-normal leading-tight sm:text-[40px]">
              A few favourites
              <br />
              to start with.
            </h2>
            <p className="mt-5 max-w-2xl text-[16px] leading-7 text-muted-foreground">
              Build your plate the way you like it — 1 spoon fried rice, 1 spoon jollof rice, coleslaw, chicken, or whatever combo you&apos;re craving.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {picks.map((item, i) => (
              <Reveal key={item.name} delay={i * 80}>
                <button type="button" className="group block h-full w-full text-left">
                  <Card className="h-full overflow-hidden p-0 transition-[border-color,transform] duration-150 ease-out group-hover:-translate-y-0.5 group-hover:border-brand/40 motion-reduce:transition-none motion-reduce:group-hover:transform-none">
                    <div className="aspect-[4/3] overflow-hidden bg-muted">
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-5">
                      <h3 className="text-[20px] font-normal text-foreground">{item.name}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.note}</p>
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <p className="text-[18px] font-normal text-brand">{item.price}</p>
                        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                          View
                          <ArrowRight02Icon size={14} className="transition-transform duration-150 group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Card>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQ */}
      <section id="faq" className="border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <p className="mb-3 text-sm text-brand">FAQ</p>
            <h2 className="text-balance text-[32px] font-normal leading-tight sm:text-[40px]">
              Questions, answered.
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-10 divide-y divide-border border-y border-border">
              {faqs.map((faq) => (
                <details key={faq.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] text-foreground">
                    <span>{faq.q}</span>
                    <span className="shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{faq.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. CTA */}
      <section className="border-b border-border px-6 py-16 sm:py-20">
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <Reveal className="w-full">
            <div className="relative w-full overflow-hidden rounded-[12px] border border-border bg-card px-5 py-12 sm:px-6 sm:py-16">
              <img
                src="https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=1600&q=80&auto=format&fit=crop"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover opacity-20"
              />
              <div className="absolute inset-0 bg-background/75" />
              <div className="relative">
                <h2 className="text-balance text-[30px] font-normal leading-tight sm:text-[40px]">
                  Hungry?
                  <br />
                  Come grab a plate.
                </h2>
                <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-muted-foreground">
                  Fresh Nigerian meals, ready fast, right on campus.
                </p>
                <div className="mt-8 flex justify-center">
                  <a href="#picks" className="inline-flex">
                    <Button icon={<ArrowRight02Icon size={16} />}>See popular picks</Button>
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. Footer */}
      <footer className="px-6 py-12 sm:py-14">
        <div className="mx-auto grid max-w-5xl gap-10 border-b border-border pb-10 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <img src="/dh.jpg" alt="" aria-hidden="true" width={36} height={36} className="h-9 w-9 rounded-full object-cover" loading="lazy" decoding="async" />
              <p className="font-heading text-base text-foreground">Distinct Homeries</p>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Fresh Nigerian food on campus, made for busy days.</p>
          </div>
          <div>
            <p className="text-sm text-foreground">Explore</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="#food" className="hover:text-foreground">What we serve</a></li>
              <li><a href="#picks" className="hover:text-foreground">Popular picks</a></li>
              <li><a href="#faq" className="hover:text-foreground">FAQ</a></li>
              <li><a href="mailto:hello@distincthomeries.com" className="hover:text-foreground">Contact</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm text-foreground">Visit</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>University campus, Nigeria</li>
              <li><a href="tel:+2340000000000" className="hover:text-foreground">+234 000 000 0000</a></li>
              <li><a href="mailto:hello@distincthomeries.com" className="hover:text-foreground">hello@distincthomeries.com</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm text-foreground">Social</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Instagram</li>
              <li>X</li>
              <li>Facebook</li>
              <li>WhatsApp</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto flex max-w-5xl flex-col gap-2 pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© <Suspense fallback="2026"><CopyrightYear /></Suspense> Distinct Homeries</p>
<p className="flex items-center gap-1">Built with <HeartCheckIcon size={14} className="text-brand" /> by <a href="https://0lamidipupo-favour.github.io" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">Dipo</a></p>
        </div>
      </footer>
    </main>
  );
}
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
