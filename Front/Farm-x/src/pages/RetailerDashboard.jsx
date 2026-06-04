import { ClipboardCheck, QrCode, ShieldCheck, ShoppingBag, Store } from "lucide-react";
import RoleDashboardShell from "../components/RoleDashboardShell";

export default function RetailerDashboard() {
  return (
    <RoleDashboardShell
      role="RETAILER"
      label="Retailer Portal"
      title="Retailer Dashboard"
      subtitle="Receive distributor handovers, inspect full product history, and keep QR proof ready for customers."
      color="#147a48"
      icon={Store}
      stats={[
        { label: "Receiving flow", value: "Verify QR", icon: QrCode },
        { label: "Shelf readiness", value: "Track", icon: ShoppingBag },
        { label: "Supplier proof", value: "Visible", icon: ShieldCheck },
        { label: "Receipt state", value: "Ready", icon: ClipboardCheck },
      ]}
      actions={[
        { label: "Open Scanner", to: "/scanner", icon: QrCode, color: "#147a48" },
      ]}
      verifyPanel={{
        title: "Receive distributor handover",
        description:
          "Paste a QR URL or product UUID to open the verification page. If the product is assigned to you, receipt confirmation appears there.",
      }}
      tasks={[
        "Scan the batch QR when it arrives at your store.",
        "Review farm, distributor, and tracking details before shelf placement.",
        "Keep the QR visible so consumers can verify product history.",
      ]}
      workflow={[
        "Scan or paste the incoming product QR.",
        "Review source, custody, and freshness details.",
        "Confirm receipt when the product is assigned to your retailer account.",
        "Use the QR as customer-facing proof of origin.",
      ]}
    />
  );
}
