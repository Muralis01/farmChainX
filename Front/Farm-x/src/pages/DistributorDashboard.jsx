import { ClipboardCheck, MapPinned, QrCode, Store, Truck } from "lucide-react";
import RoleDashboardShell from "../components/RoleDashboardShell";

export default function DistributorDashboard() {
  return (
    <RoleDashboardShell
      role="DISTRIBUTOR"
      label="Distributor Portal"
      title="Distributor Dashboard"
      subtitle="Scan farmer QR codes, confirm pickup, add movement updates, and complete retail handover."
      color="#147a48"
      icon={Truck}
      stats={[
        { label: "Pickup flow", value: "Scan QR", icon: QrCode },
        { label: "Warehouse updates", value: "Live", icon: MapPinned },
        { label: "Retail handover", value: "Ready", icon: Store },
        { label: "Custody proof", value: "On-chain", icon: ClipboardCheck },
      ]}
      actions={[
        { label: "Open Scanner", to: "/scanner", icon: QrCode, color: "#147a48" },
      ]}
      verifyPanel={{
        title: "Product handover actions",
        description:
          "Paste a product QR URL or UUID to open the verification page. Receipt, tracking, and handover actions appear there based on live chain state.",
      }}
      tasks={[
        "Confirm receipt from the farmer when a batch enters your custody.",
        "Add warehouse or transit updates as the product moves.",
        "Choose a retailer and complete handover from the product page.",
      ]}
      workflow={[
        "Scan the farmer QR code.",
        "Confirm receipt on the verify page.",
        "Add transit updates while the batch is in your custody.",
        "Complete handover to a retailer from the same product screen.",
      ]}
    />
  );
}
