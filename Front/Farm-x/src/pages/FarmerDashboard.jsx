import { BarChart3, Leaf, PackagePlus, QrCode, Sprout, Truck } from "lucide-react";
import RoleDashboardShell from "../components/RoleDashboardShell";

export default function FarmerDashboard() {
  return (
    <RoleDashboardShell
      role="FARMER"
      label="Farmer Portal"
      title="Farmer Dashboard"
      subtitle="Register products, manage harvest visibility, and prepare QR-backed batches for the supply chain."
      color="#147a48"
      icon={Sprout}
      stats={[
        { label: "Active fields", value: "12", icon: Leaf },
        { label: "Ready harvests", value: "4", icon: PackagePlus },
        { label: "Shipment requests", value: "9", icon: Truck },
        { label: "Traceable batches", value: "Live", icon: QrCode },
      ]}
      actions={[
        { label: "Register Product", to: "/products/upload", icon: PackagePlus },
        { label: "My Products", to: "/products/my", icon: BarChart3, color: "#0f766e" },
      ]}
      tasks={[
        "Add a new crop batch to the traceability system.",
        "Review product QR codes before distributor pickup.",
        "Keep harvest, price, and quantity details ready for downstream verification.",
      ]}
      workflow={[
        "Register a product with harvest and quality details.",
        "Share the generated QR with the distributor at pickup.",
        "Use product history to prove source and freshness.",
        "Request admin access only when you need elevated platform controls.",
      ]}
    />
  );
}
