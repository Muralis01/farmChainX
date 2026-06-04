import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, PackagePlus, QrCode, ScanSearch, ShieldCheck, Sprout } from "lucide-react";
import { extractUserRole, getDashboardPath, getRoleConfig, getStoredUser } from "../utils/auth";

function getPageContext(pathname, roleLabel) {
  if (pathname.startsWith("/login")) {
    return {
      title: "Secure sign in",
      text: "Use the correct role portal so FarmChainX opens the right workspace after login.",
    };
  }

  if (pathname.startsWith("/register")) {
    return {
      title: "Role-based account setup",
      text: "Create an account for the supply-chain role you will use across products, scans, and dashboards.",
    };
  }

  if (pathname.startsWith("/products/upload")) {
    return {
      title: "Product traceability starts here",
      text: "Upload product details with clean records that can be verified later through QR scanning.",
    };
  }

  if (pathname.startsWith("/products/my")) {
    return {
      title: "Your product workspace",
      text: "Manage farmer product records and keep the chain of custody ready for verification.",
    };
  }

  if (pathname.startsWith("/scanner") || pathname.startsWith("/verify")) {
    return {
      title: "Scan and verify",
      text: "Check product origin, movement, freshness, and feedback from a single traceable record.",
    };
  }

  if (pathname.startsWith("/freshness")) {
    return {
      title: "Freshness insights",
      text: "Use detection tools alongside supply-chain data to make better product decisions.",
    };
  }

  if (pathname.startsWith("/admin")) {
    return {
      title: "Admin control center",
      text: "Review users, promotions, and platform activity with secure administrator access.",
    };
  }

  if (pathname.startsWith("/dashboard")) {
    return {
      title: `${roleLabel || "Role"} dashboard`,
      text: "Track the work that matters for your current FarmChainX role.",
    };
  }

  return {
    title: "Transparent agricultural supply chains",
    text: "FarmChainX connects farmers, distributors, retailers, and consumers through traceable product records.",
  };
}

export default function Footer() {
  const location = useLocation();
  const [storedUser, setStoredUser] = useState(() => getStoredUser());
  const userRole = extractUserRole(storedUser);
  const roleLabel = getRoleConfig(userRole)?.label;
  const isLoggedIn = Boolean(storedUser?.token);

  useEffect(() => {
    function syncStoredUser() {
      setStoredUser(getStoredUser());
    }

    window.addEventListener("storage", syncStoredUser);
    window.addEventListener("farmchainx-auth-change", syncStoredUser);
    return () => {
      window.removeEventListener("storage", syncStoredUser);
      window.removeEventListener("farmchainx-auth-change", syncStoredUser);
    };
  }, []);

  const pageContext = getPageContext(location.pathname, roleLabel);

  const quickLinks = [
    { to: "/", label: "Home" },
    isLoggedIn
      ? { to: getDashboardPath(userRole), label: "Dashboard", icon: LayoutDashboard }
      : { to: "/login", label: "Login" },
    isLoggedIn
      ? { to: "/scanner", label: "Scanner", icon: QrCode }
      : { to: "/register", label: "Register" },
    { to: "/freshness", label: "Freshness", icon: ScanSearch },
    userRole === "FARMER" ? { to: "/products/upload", label: "Upload", icon: PackagePlus } : null,
    userRole === "ADMIN" ? { to: "/admin/overview", label: "Admin", icon: ShieldCheck } : null,
  ].filter(Boolean);

  return (
    <footer className="bg-gradient-to-r from-[#1f7a45] to-[#2e7d32] px-5 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-6 border-b border-white/20 pb-6 lg:grid-cols-[1.1fr_1fr_0.8fr] lg:items-start">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <Sprout size={22} />
            </div>
            <div>
              <h3 className="text-xl font-black tracking-tight">FarmChainX</h3>
              <p className="mt-1 max-w-md text-sm leading-6 text-white/82">
                Transforming agriculture through transparent supply-chain records.
              </p>
            </div>
          </div>

          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-white/70">
              {pageContext.title}
            </p>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/82">{pageContext.text}</p>
          </div>

          <div className="flex flex-wrap gap-3 lg:justify-end">
            {quickLinks.map(({ to, label, icon: LinkIcon }) => (
              <Link
                key={`${to}-${label}`}
                to={to}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white/90 transition hover:bg-white hover:text-emerald-800"
              >
                {LinkIcon ? <LinkIcon size={15} /> : null}
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-5 text-sm text-white/75 md:flex-row md:items-center md:justify-between">
          <p>Copyright {new Date().getFullYear()} FarmChainX. All rights reserved.</p>
          <p>
            {isLoggedIn
              ? `Signed in${roleLabel ? ` as ${roleLabel}` : ""}.`
              : "Role-based access for farmers, distributors, retailers, and consumers."}
          </p>
        </div>
      </div>
    </footer>
  );
}
