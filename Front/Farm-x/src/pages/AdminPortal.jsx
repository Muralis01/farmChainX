import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  Crown,
  Eye,
  Hash,
  ImageOff,
  Inbox,
  LayoutDashboard,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Trash2,
  TrendingUp,
  Truck,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  extractUserRole,
  getStoredToken,
  getStoredUser,
  normalizeRole as normalizeStoredRole,
} from "../utils/auth";

function getHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : undefined;
}

async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function formatDate(value, withTime = false) {
  if (!value) return "Not set";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      ...(withTime ? { timeStyle: "short" } : {}),
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}

function normalizeRole(role) {
  const value = normalizeStoredRole(role);
  return value ? `ROLE_${value}` : "";
}

function derivePrimaryRole(roles) {
  const set = new Set((roles || []).map(normalizeRole));
  if (set.has("ROLE_ADMIN")) return "ADMIN";
  if (set.has("ROLE_FARMER")) return "FARMER";
  if (set.has("ROLE_DISTRIBUTOR")) return "DISTRIBUTOR";
  if (set.has("ROLE_RETAILER")) return "RETAILER";
  if (set.has("ROLE_CONSUMER")) return "CONSUMER";
  return "USER";
}

function resolveAssetUrl(path) {
  if (!path) return "";
  const normalized = String(path).trim().replaceAll("\\", "/");
  if (/^(https?:|data:|blob:)/i.test(normalized)) return normalized;
  return normalized.startsWith("/") ? `http://localhost:8080${normalized}` : `http://localhost:8080/${normalized}`;
}

function getProductImageUrl(product) {
  return `http://localhost:8080/api/products/${product.id}/image`;
}

function normalizeProductList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.products)) return data.products;
  return [];
}

const ROLE_META = {
  ADMIN: { icon: Crown, bg: "bg-violet-50", text: "text-violet-700", border: "border-violet-100" },
  FARMER: { icon: Sprout, bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-100" },
  DISTRIBUTOR: { icon: Truck, bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-100" },
  RETAILER: { icon: ShoppingBag, bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-100" },
  CONSUMER: { icon: User, bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-100" },
  USER: { icon: User, bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-100" },
};

function Avatar({ name }) {
  const initials = (name || "?").split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1f7a45] to-[#2e7d32] text-sm font-bold text-white">
      {initials}
    </div>
  );
}

function RoleBadge({ role }) {
  const meta = ROLE_META[role] || ROLE_META.USER;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${meta.bg} ${meta.text} ${meta.border}`}>
      <Icon size={12} />
      {role}
    </span>
  );
}

function StatCard({ label, value, helper, icon, tone = "emerald" }) {
  const Icon = icon;
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700",
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return (
    <div className="flex items-center gap-4 rounded-[20px] border border-emerald-100 bg-white p-5 shadow-[0_16px_42px_rgba(15,23,42,0.08)]">
      <div className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl ${tones[tone] || tones.emerald}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-black text-slate-900">{value ?? 0}</p>
        <p className="mt-1 text-xs text-slate-400">{helper}</p>
      </div>
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-emerald-100 bg-emerald-50/35 py-16 text-center">
      <Inbox size={36} className="mb-4 text-emerald-500" />
      <p className="text-lg font-bold text-slate-800">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function ProductImage({ product }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const fallbackUrl = resolveAssetUrl(product?.imagePath || product?.imageUrl);
  const sources = [getProductImageUrl(product), fallbackUrl].filter(Boolean);
  const imageUrl = sources[sourceIndex];

  if (!product?.id || !imageUrl || sourceIndex < 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-emerald-950/10 text-emerald-800/40">
        <ImageOff size={34} />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={product.cropName || "Product"}
      className="h-full w-full object-cover"
      onError={() => setSourceIndex((value) => (value < sources.length - 1 ? value + 1 : -1))}
    />
  );
}

function ProductDetail({ product, onClose, onDelete }) {
  if (!product) return null;
  const history = Array.isArray(product.trackingHistory) ? product.trackingHistory : [];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-[24px] bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Product details</p>
            <h3 className="mt-1 text-xl font-black text-slate-900">{product.cropName || "Farm Product"}</h3>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="grid max-h-[calc(90vh-76px)] overflow-y-auto lg:grid-cols-[320px_1fr]">
          <div className="border-b border-slate-100 p-5 lg:border-b-0 lg:border-r">
            <div className="h-60 overflow-hidden rounded-[20px] bg-emerald-50">
              <ProductImage product={product} />
            </div>
            <button type="button" onClick={() => onDelete(product.id)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100">
              <Trash2 size={16} />
              Delete product
            </button>
          </div>

          <div className="space-y-5 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Product ID", `#${product.id}`, Hash],
                ["Farmer", product.farmer?.name || product.farmerName || "Unknown", User],
                ["Harvest", formatDate(product.harvestDate), CalendarDays],
                ["Expires", formatDate(product.expiryDate), CalendarDays],
                ["Quality", product.qualityGrade || "Pending", ShieldCheck],
                ["Location", product.displayLocation || product.gpsLocation || "Not set", MapPin],
              ].map(([label, value, Icon]) => (
                <div key={label} className="rounded-[16px] border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                    <Icon size={13} />
                    {label}
                  </div>
                  <p className="break-words text-sm font-bold text-slate-800">{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-[16px] border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-bold">Public UUID</p>
              <p className="mt-1 break-all font-mono text-xs">{product.publicUuid || "Not generated"}</p>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-black uppercase tracking-wide text-slate-500">Supply chain history</h4>
              <div className="space-y-3">
                {history.map((item, index) => (
                  <div key={`${item.id || "initial"}-${index}`} className="rounded-[16px] border border-slate-200 p-4">
                    <p className="text-sm font-bold text-slate-900">{item.notes || "Tracking update"}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.location || "Unknown location"} / {formatDate(item.timestamp, true)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPortal() {
  const location = useLocation();
  const storedUser = useMemo(() => getStoredUser(), []);
  const token = useMemo(() => getStoredToken(), []);
  const userRole = extractUserRole(storedUser);

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productLoading, setProductLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const section = useMemo(() => {
    if (location.pathname.includes("/users")) return "users";
    if (location.pathname.includes("/products")) return "products";
    if (location.pathname.includes("/promotion-requests")) return "promotion-requests";
    return "overview";
  }, [location.pathname]);

  const loadOverview = useCallback(async () => {
    const response = await fetch("http://localhost:8080/api/admin/overview", { headers: getHeaders(token) });
    const data = await readJsonResponse(response);
    if (!response.ok) throw new Error(data?.error || "Failed to load overview");
    setOverview(data);
  }, [token]);

  const loadUsers = useCallback(async () => {
    const response = await fetch("http://localhost:8080/api/admin/users", { headers: getHeaders(token) });
    const data = await readJsonResponse(response);
    if (!response.ok) throw new Error(data?.error || "Failed to load users");
    setUsers((Array.isArray(data) ? data : []).map((user) => {
      const roles = (user.roles || []).map(normalizeRole);
      return { ...user, roles, isAdmin: roles.includes("ROLE_ADMIN"), primaryRole: derivePrimaryRole(roles) };
    }));
  }, [token]);

  const loadRequests = useCallback(async () => {
    const response = await fetch("http://localhost:8080/api/admin/promotion-requests", { headers: getHeaders(token) });
    const data = await readJsonResponse(response);
    if (!response.ok) throw new Error(data?.error || "Failed to load requests");
    setRequests(Array.isArray(data) ? data : []);
  }, [token]);

  const loadProducts = useCallback(async () => {
    const adminResponse = await fetch("http://localhost:8080/api/admin/products?size=100&sort=id,desc", { headers: getHeaders(token) });
    const adminData = await readJsonResponse(adminResponse);

    if (adminResponse.ok) {
      setProducts(normalizeProductList(adminData));
      return;
    }

    const fallbackResponse = await fetch("http://localhost:8080/api/products/filter", { headers: getHeaders(token) });
    const fallbackData = await readJsonResponse(fallbackResponse);
    if (!fallbackResponse.ok) throw new Error(adminData?.error || fallbackData?.error || "Failed to load products");
    setProducts(normalizeProductList(fallbackData));
  }, [token]);

  useEffect(() => {
    async function run() {
      if (!storedUser || userRole !== "ADMIN") {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        await Promise.all([loadOverview(), loadUsers(), loadRequests(), loadProducts()]);
      } catch (error) {
        alert(error.message || "Failed to load admin portal");
      } finally {
        setLoading(false);
      }
    }
    run();
  }, [loadOverview, loadProducts, loadRequests, loadUsers, storedUser, userRole]);

  if (!storedUser) return <Navigate to="/login/admin" replace />;
  if (userRole !== "ADMIN") return <Navigate to="/" replace />;

  async function promote(userId) {
    if (!window.confirm("Promote this user to Admin?")) return;
    try {
      const response = await fetch(`http://localhost:8080/api/admin/promote/${userId}`, { method: "POST", headers: getHeaders(token) });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || data?.message || "Promotion failed");
      alert(typeof data === "string" ? data : "User promoted to Admin successfully!");
      loadUsers();
      loadRequests();
      loadOverview();
    } catch (error) {
      alert(error.message || "Promotion failed");
    }
  }

  async function viewProduct(id) {
    setProductLoading(true);
    try {
      const adminResponse = await fetch(`http://localhost:8080/api/admin/products/${id}`, { headers: getHeaders(token) });
      const adminData = await readJsonResponse(adminResponse);

      if (adminResponse.ok) {
        setSelectedProduct(adminData);
        return;
      }

      const fallbackResponse = await fetch(`http://localhost:8080/api/products/${id}/details`, { headers: getHeaders(token) });
      const fallbackData = await readJsonResponse(fallbackResponse);
      if (!fallbackResponse.ok) throw new Error(adminData?.error || fallbackData?.error || "Failed to load product details");
      setSelectedProduct(fallbackData);
    } catch (error) {
      alert(error.message || "Failed to load product details");
    } finally {
      setProductLoading(false);
    }
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product and its related feedback/chain logs?")) return;
    try {
      const response = await fetch(`http://localhost:8080/api/products/${id}`, { method: "DELETE", headers: getHeaders(token) });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || data?.message || "Failed to delete product");
      setSelectedProduct(null);
      loadProducts();
      loadOverview();
    } catch (error) {
      alert(error.message || "Failed to delete product");
    }
  }

  async function handleRequestAction(requestId, action) {
    if (action === "reject" && !window.confirm("Reject this admin request?")) return;
    try {
      const response = await fetch(`http://localhost:8080/api/admin/promotion-requests/${requestId}/${action}`, { method: "POST", headers: getHeaders(token) });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || "Request update failed");
      alert(action === "approve" ? "Admin access granted!" : "Request rejected");
      setRequests(Array.isArray(data) ? data : []);
      loadUsers();
      loadOverview();
    } catch (error) {
      alert(error.message || "Request update failed");
    }
  }

  const navItems = [
    { key: "overview", label: "Overview", icon: LayoutDashboard, to: "/admin/overview" },
    { key: "users", label: "All Users", icon: Users, to: "/admin/users" },
    { key: "products", label: "Products", icon: Package, to: "/admin/products", badge: products.length },
    { key: "promotion-requests", label: "Admin Requests", icon: ShieldAlert, to: "/admin/promotion-requests", badge: requests.length },
  ];

  const titles = {
    overview: ["Dashboard Overview", "Platform statistics at a glance"],
    users: ["User Management", `${users.length} registered accounts`],
    products: ["Product Management", `${products.length} products in the platform`],
    "promotion-requests": ["Admin Requests", `${requests.length} pending review`],
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fdf8] to-[#e8f5e8] px-5 py-10 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="relative mb-8 overflow-hidden rounded-[28px] border border-white/40 bg-gradient-to-br from-[#052e16] via-[#1f7a45] to-[#0f766e] px-6 py-8 text-white shadow-[0_26px_70px_rgba(5,46,22,0.24)] sm:px-10">
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-100">
                <ShieldCheck size={13} />
                Admin Console
              </div>
              <h1 className="text-[clamp(2.1rem,4vw,3.4rem)] font-bold leading-tight tracking-normal text-white">{titles[section]?.[0]}</h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-white/82">{titles[section]?.[1]}</p>
            </div>
            <div className="flex items-center gap-3 rounded-[18px] border border-white/20 bg-white/15 p-4 backdrop-blur">
              <Avatar name={storedUser?.name || storedUser?.email} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{storedUser?.name || "Admin"}</p>
                <p className="truncate text-xs text-white/70">{storedUser?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="h-fit rounded-[24px] border border-emerald-100 bg-white p-4 shadow-[0_16px_42px_rgba(15,23,42,0.08)]">
            <nav className="space-y-2">
              {navItems.map(({ key, label, icon: NavIcon, to, badge }) => {
                const active = section === key;
                return (
                  <Link key={key} to={to} className={`flex items-center justify-between rounded-[14px] px-4 py-3 text-sm font-bold transition ${active ? "bg-emerald-700 text-white shadow-sm" : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"}`}>
                    <span className="flex items-center gap-3">
                      <NavIcon size={17} />
                      {label}
                    </span>
                    {badge > 0 ? <span className={`rounded-full px-2 py-0.5 text-[10px] ${active ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"}`}>{badge}</span> : null}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <main className="min-w-0 rounded-[24px] border border-emerald-100 bg-white p-5 shadow-[0_16px_42px_rgba(15,23,42,0.08)] sm:p-7">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-28 text-slate-500">
                <Loader2 size={32} className="mb-4 animate-spin text-emerald-600" />
                <p className="text-sm font-medium">Loading admin portal...</p>
              </div>
            ) : null}

            {!loading && section === "overview" ? (
              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total Users" value={overview?.totalUsers} helper="Active accounts" icon={Users} />
                <StatCard label="Products" value={overview?.totalProducts} helper="Listed products" icon={Package} tone="teal" />
                <StatCard label="Supply Logs" value={overview?.totalLogs} helper="Chain entries" icon={ScrollText} tone="amber" />
                <StatCard label="Feedbacks" value={overview?.totalFeedbacks} helper="User submissions" icon={MessageSquare} tone="violet" />
              </section>
            ) : null}

            {!loading && section === "users" ? (
              <div className="overflow-hidden rounded-[20px] border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50">
                      <tr>{["User", "Email", "Role", "Action"].map((heading) => <th key={heading} className="px-6 py-4 text-left text-xs font-bold uppercase tracking-widest text-slate-500">{heading}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((user) => (
                        <tr key={user.id} className="transition hover:bg-slate-50">
                          <td className="px-6 py-4"><div className="flex items-center gap-3"><Avatar name={user.name} /><span className="font-semibold text-slate-900">{user.name}</span></div></td>
                          <td className="px-6 py-4 text-sm text-slate-500">{user.email}</td>
                          <td className="px-6 py-4"><RoleBadge role={user.primaryRole} /></td>
                          <td className="px-6 py-4">
                            {user.isAdmin ? (
                              <div className="flex items-center gap-2 text-emerald-700"><ShieldCheck size={15} /><span className="text-sm font-bold">Admin</span></div>
                            ) : (
                              <button type="button" onClick={() => promote(user.id)} className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800">
                                <TrendingUp size={13} /> Promote
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {!loading && section === "products" ? (
              products.length === 0 ? <EmptyState title="No products yet" description="Uploaded products will appear here." /> : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {products.map((product) => (
                    <article key={product.id} className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                      <div className="h-44 bg-emerald-50"><ProductImage product={product} /></div>
                      <div className="space-y-4 p-4">
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="line-clamp-1 text-lg font-black text-slate-900">{product.cropName || "Farm Product"}</h3>
                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${product.inFarmerHand ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                              {product.inFarmerHand ? "Farmer hand" : "In chain"}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm text-slate-500">{product.farmer?.name || "Unknown farmer"} / {product.farmer?.email || "No email"}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl bg-slate-50 p-3"><p className="font-bold text-slate-400">Harvest</p><p className="mt-1 font-semibold text-slate-800">{formatDate(product.harvestDate)}</p></div>
                          <div className="rounded-xl bg-slate-50 p-3"><p className="font-bold text-slate-400">Quality</p><p className="mt-1 font-semibold text-slate-800">{product.qualityGrade || "Pending"}</p></div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => viewProduct(product.id)} disabled={productLoading} className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100">
                            <Eye size={15} /> View
                          </button>
                          <button type="button" onClick={() => deleteProduct(product.id)} className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100">
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : null}

            {!loading && section === "promotion-requests" ? (
              <div className="space-y-4">
                {requests.length === 0 ? <EmptyState title="All caught up" description="No pending admin access requests." /> : requests.map((request) => {
                  const requestUser = request.user || {};
                  const requestName = requestUser.name || "Unknown user";
                  return (
                    <div key={request.id} className="flex flex-col justify-between gap-5 rounded-[20px] border border-slate-200 bg-white p-5 transition hover:bg-slate-50 md:flex-row md:items-center">
                      <div className="flex min-w-0 items-center gap-4">
                        <Avatar name={requestName} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2"><p className="font-bold text-slate-900">{requestName}</p><span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">Pending</span></div>
                          <p className="mt-1 text-sm text-slate-500">{requestUser.email || "No email"} / {formatDate(request.requestedAt, true)}</p>
                        </div>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-3">
                        <button type="button" onClick={() => handleRequestAction(request.id, "approve")} className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"><CheckCircle2 size={15} /> Approve</button>
                        <button type="button" onClick={() => handleRequestAction(request.id, "reject")} className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100"><XCircle size={15} /> Reject</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </main>
        </div>
      </div>

      <ProductDetail product={selectedProduct} onClose={() => setSelectedProduct(null)} onDelete={deleteProduct} />
    </div>
  );
}
