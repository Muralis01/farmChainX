import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowRightCircle,
  CheckCircle,
  Leaf,
  Settings,
  Shield,
  ShoppingCart,
  Sprout,
  Star,
  Store,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { getRoleLoginPath } from "../utils/auth";

const roles = [
  {
    title: "Farmer",
    icon: Leaf,
    desc: "Manage harvests, register traceable products, and sell into the verified supply chain.",
    path: getRoleLoginPath("FARMER"),
    color: "#2e7d32",
    features: ["Crop registration", "QR traceability", "Direct supply", "Harvest visibility"],
  },
  {
    title: "Distributor",
    icon: Truck,
    desc: "Confirm pickup, record transit updates, and hand products over to trusted retailers.",
    path: getRoleLoginPath("DISTRIBUTOR"),
    color: "#0277bd",
    features: ["Pickup proof", "Transit tracking", "Retail handover", "Chain custody"],
  },
  {
    title: "Retailer",
    icon: Store,
    desc: "Receive verified batches and keep product history available for downstream customers.",
    path: getRoleLoginPath("RETAILER"),
    color: "#f57c00",
    features: ["Batch receiving", "Supplier proof", "Shelf readiness", "Customer trust"],
  },
  {
    title: "Consumer",
    icon: ShoppingCart,
    desc: "Scan QR codes to inspect product origin, freshness, ownership, and supply history.",
    path: getRoleLoginPath("CONSUMER"),
    color: "#6a1b9a",
    features: ["QR scanning", "Origin details", "Freshness checks", "Product reviews"],
  },
  {
    title: "Admin",
    icon: Settings,
    desc: "Oversee users, approve admin access, and monitor system-wide activity.",
    path: getRoleLoginPath("ADMIN"),
    color: "#c62828",
    features: ["User management", "Admin approvals", "Platform metrics", "Role control"],
  },
];

const journey = [
  {
    title: "Farming",
    description: "Fresh produce is registered by verified farmers.",
    icon: Sprout,
    color: "#2e7d32",
  },
  {
    title: "Distribution",
    description: "Distributors confirm pickup and add movement records.",
    icon: Truck,
    color: "#0277bd",
  },
  {
    title: "Retail",
    description: "Retailers receive batches with the full chain visible.",
    icon: Store,
    color: "#f57c00",
  },
  {
    title: "Consumer",
    description: "Customers scan and verify the complete journey.",
    icon: ShoppingCart,
    color: "#6a1b9a",
  },
];

const benefits = [
  {
    for: "Farmers",
    points: ["Direct market access", "Transparent ownership", "Product QR identity", "Better buyer confidence"],
  },
  {
    for: "Distributors",
    points: ["Reliable sourcing", "Clear custody updates", "Simple handover flow", "Reduced disputes"],
  },
  {
    for: "Retailers",
    points: ["Verified inventory", "Traceable suppliers", "Quality context", "Customer-facing proof"],
  },
  {
    for: "Consumers",
    points: ["Source transparency", "Freshness confidence", "Supply-chain history", "Trust at purchase"],
  },
];

const features = [
  {
    icon: TrendingUp,
    title: "Fairer Supply",
    description: "Each stage has clearer visibility, helping stakeholders understand product movement and value.",
  },
  {
    icon: Users,
    title: "Connected Roles",
    description: "Farmers, distributors, retailers, consumers, and admins each get a dedicated workflow.",
  },
  {
    icon: Shield,
    title: "Traceable Proof",
    description: "Product QR pages turn supply-chain events into readable proof for every participant.",
  },
];

function SectionHeading({ title, subtitle }) {
  return (
    <div className="mx-auto mb-10 max-w-3xl text-center">
      <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
      <p className="mt-3 text-base leading-7 text-slate-600">{subtitle}</p>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState(null);

  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#f8fdf8_0%,#e8f5e8_100%)]">
      <main className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8">
        <section className="text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-bold text-emerald-800 shadow-sm">
            <Sprout size={16} />
            Transparent farm-to-table network
          </div>
          <h1 className="mx-auto max-w-4xl bg-gradient-to-r from-[#1f7a45] to-[#2e7d32] bg-clip-text text-5xl font-black tracking-tight text-transparent sm:text-6xl">
            Farm ChainX Portal
          </h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            A connected agricultural supply-chain platform for registering products,
            tracking custody, verifying freshness, and building trust from farm to shelf.
          </p>
          <div className="mx-auto mt-10 overflow-hidden rounded-[24px] border border-white bg-white p-2 shadow-2xl shadow-emerald-900/10">
            <img
              src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1200&h=520&fit=crop&crop=center"
              alt="Farm fields showing agricultural supply chain origin"
              className="h-[280px] w-full rounded-[18px] object-cover sm:h-[420px]"
            />
          </div>
        </section>

        <div className="mx-auto my-14 h-1 w-28 rounded-full bg-gradient-to-r from-[#1f7a45] to-[#2e7d32]" />

        <section className="rounded-[24px] border border-slate-100 bg-white px-5 py-10 shadow-xl shadow-slate-900/5 sm:px-10">
          <SectionHeading
            title="The Farm ChainX Journey"
            subtitle="Follow a product as each role confirms the next step in the chain."
          />
          <div className="grid gap-5 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-center">
            {journey.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="contents">
                  <div
                    className="rounded-2xl border bg-white p-6 text-center"
                    style={{ borderColor: `${step.color}25` }}
                  >
                    <div
                      className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full"
                      style={{ background: `${step.color}18`, color: step.color }}
                    >
                      <Icon size={30} />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: step.color }}>
                      Step {index + 1}
                    </p>
                    <h3 className="mt-2 text-xl font-bold text-slate-900">{step.title}</h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{step.description}</p>
                  </div>
                  {index < journey.length - 1 ? (
                    <ArrowRightCircle className="mx-auto hidden text-slate-300 lg:block" size={34} />
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-14 rounded-[24px] border border-slate-100 bg-white px-5 py-10 shadow-xl shadow-slate-900/5 sm:px-10">
          <SectionHeading
            title="Benefits for Every Stakeholder"
            subtitle="The same product data becomes useful in different ways for every participant."
          />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {benefits.map((benefit) => (
              <div key={benefit.for} className="rounded-2xl border border-emerald-100 bg-[#f8fdf8] p-6">
                <h3 className="text-center text-xl font-bold text-[#1f7a45]">{benefit.for}</h3>
                <div className="mt-5 space-y-3">
                  {benefit.points.map((point) => (
                    <div key={point} className="flex items-start gap-3 text-sm text-slate-600">
                      <CheckCircle size={18} className="mt-0.5 flex-shrink-0 text-[#1f7a45]" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            title="Why Choose Farm ChainX?"
            subtitle="A practical platform for trust, traceability, and daily supply-chain work."
          />
          <div className="grid gap-6 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="rounded-[20px] border border-slate-100 bg-white p-8 text-center shadow-xl shadow-slate-900/5">
                  <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#1f7a45]">
                    <Icon size={28} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-4 text-sm leading-6 text-slate-600">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            title="Join the Agricultural Revolution"
            subtitle="Choose your portal and continue with the workflow that matches your role."
          />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {roles.map((role, index) => {
              const Icon = role.icon;
              const active = hoveredCard === index;

              return (
                <button
                  key={role.title}
                  type="button"
                  onClick={() => navigate(role.path)}
                  onMouseEnter={() => setHoveredCard(index)}
                  onMouseLeave={() => setHoveredCard(null)}
                  className="group relative overflow-hidden rounded-[20px] border bg-white p-7 text-left shadow-xl shadow-slate-900/5 transition duration-300 hover:-translate-y-1"
                  style={{
                    borderColor: `${role.color}16`,
                    boxShadow: active
                      ? `0 20px 40px rgba(0,0,0,0.14), 0 0 0 1px ${role.color}20`
                      : "0 8px 30px rgba(0,0,0,0.08)",
                  }}
                >
                  <div className="absolute inset-x-0 top-0 h-1" style={{ background: role.color }} />
                  <div
                    className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl"
                    style={{ background: `${role.color}16`, color: role.color }}
                  >
                    <Icon size={28} />
                  </div>
                  <h3 className="text-2xl font-bold" style={{ color: role.color }}>
                    {role.title}
                  </h3>
                  <p className="mt-3 min-h-[72px] text-sm leading-6 text-slate-600">{role.desc}</p>
                  <div className="mt-5 space-y-2">
                    {role.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-2 text-sm text-slate-600">
                        <CheckCircle size={16} style={{ color: role.color }} />
                        {feature}
                      </div>
                    ))}
                  </div>
                  <div
                    className="mt-6 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white"
                    style={{ background: `linear-gradient(135deg, ${role.color}, ${role.color}dd)` }}
                  >
                    Enter Portal
                    <ArrowRight size={17} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

    </div>
  );
}
