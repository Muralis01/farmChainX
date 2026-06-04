import {
  BadgeCheck,
  ClipboardCheck,
  MessageSquareText,
  QrCode,
  ScanLine,
  ShieldCheck,
  ShoppingBasket,
  Star,
} from "lucide-react";
import RoleDashboardShell from "../components/RoleDashboardShell";

export default function ConsumerDashboard() {
  return (
    <RoleDashboardShell
      role="CONSUMER"
      label="Consumer Portal"
      title="Consumer Dashboard"
      subtitle="Follow a product from shelf to source, check freshness details, and share feedback after purchase."
      color="#147a48"
      icon={ScanLine}
      stats={[
        { label: "Scan product", value: "Step 1", icon: QrCode },
        { label: "Check details", value: "Step 2", icon: ClipboardCheck },
        { label: "Decide purchase", value: "Step 3", icon: ShoppingBasket },
        { label: "Share review", value: "Step 4", icon: Star },
      ]}
      actions={[
        { label: "Open Scanner", to: "/scanner", icon: QrCode, color: "#147a48" },
      ]}
      tasks={[
        "Scan the QR code on the product package at the store.",
        "Check crop name, manufactured date, expiry date, soil type, pesticides used, and farm origin.",
        "Review the supply-chain journey before buying.",
        "Submit a star rating and comment after checking the product.",
      ]}
      workflow={[
        "Pick up a product and scan its FarmChainX QR code.",
        "Read the product details and expiry information.",
        "Inspect the chain history from farm to distributor to retailer.",
        "Buy only when the record looks trustworthy and complete.",
        "Leave feedback with a star rating so other consumers can compare real experiences.",
      ]}
    />
  );
}
