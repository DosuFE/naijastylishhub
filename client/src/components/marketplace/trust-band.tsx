import { CreditCard, Headphones, RotateCcw, ShieldCheck } from "lucide-react";

const guarantees = [
  {
    icon: ShieldCheck,
    title: "Buyer protection",
    body: "We hold payment until you confirm the item arrived as described.",
  },
  {
    icon: CreditCard,
    title: "Secure payments",
    body: "Card, transfer and USSD through Paystack and Flutterwave.",
  },
  {
    icon: RotateCcw,
    title: "7-day returns",
    body: "Ready-to-wear can be returned if it does not fit. Bespoke is remade.",
  },
  {
    icon: Headphones,
    title: "Real support",
    body: "Nigerian-based team, reachable on WhatsApp and phone.",
  },
];

export function TrustBand() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {guarantees.map((item) => (
        <li
          key={item.title}
          className="flex gap-3 rounded-xl border border-border bg-card p-4"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
            <item.icon className="size-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">{item.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{item.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
