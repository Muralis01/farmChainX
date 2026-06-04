import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  CalendarX,
  ClipboardCheck,
  Eye,
  FlaskConical,
  Layers,
  Link2,
  Map,
  MapPin,
  ShieldCheck,
  Sprout,
  Star,
} from "lucide-react";
import { useParams } from "react-router-dom";
import { extractUserRole, getStoredToken, getStoredUser } from "../utils/auth";

function decodeJwtPayload(token) {
  if (!token) return null;
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(window.atob(normalized));
  } catch {
    return null;
  }
}

function formatDate(value, options = {}) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: options.dateOnly ? undefined : "short",
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}

function fieldValue(value, fallback = "Not provided") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function mapRoleName(role) {
  const map = {
    DISTRIBUTOR: "Distributor",
    RETAILER: "Retailer",
    FARMER: "Farmer",
    ADMIN: "Admin",
    CONSUMER: "Consumer",
  };
  return map[role] || "Guest";
}

function resolveAssetUrl(path) {
  if (!path) return "";
  const normalized = String(path).trim().replaceAll("\\", "/");
  if (/^(https?:|data:|blob:)/i.test(normalized)) return normalized;
  return normalized.startsWith("/")
    ? `http://localhost:8080${normalized}`
    : `http://localhost:8080/${normalized}`;
}

function getProductImagePath(product) {
  return product?.imageUrl || product?.imagePath || product?.image || "";
}

function getProductImageUrl(product) {
  const id = product?.productId || product?.id;
  return id ? `http://localhost:8080/api/products/${id}/image` : "";
}

function parseGpsCoordinates(value) {
  if (!value) return null;

  if (typeof value === "object") {
    const lat = Number(value.lat ?? value.latitude);
    const lon = Number(value.lng ?? value.lon ?? value.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
    return null;
  }

  const text = String(value).trim();

  try {
    const parsed = JSON.parse(text);
    const fromJson = parseGpsCoordinates(parsed);
    if (fromJson) return fromJson;
  } catch {
    // Continue with plain-text coordinate parsing.
  }

  const matches = text.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length < 2) return null;

  const lat = Number(matches[0]);
  const lon = Number(matches[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

  return { lat, lon };
}

function formatCoordinates(coords) {
  if (!coords) return "";
  return `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)}`;
}

function actorFromLog(log) {
  const createdBy = (log?.createdBy || "").trim();
  if (createdBy) return createdBy;
  const from = log?.fromUserId ?? null;
  const to = log?.toUserId ?? null;
  const confirmed = Boolean(log?.confirmed);
  if (from === null && to !== null && confirmed) return "Distributor";
  if (from !== null && to !== null && from === to && confirmed) return "Distributor";
  if (from !== null && to !== null && from !== to && confirmed) return "Retailer";
  if (from === null && to === null && !confirmed) return "Farmer";
  return "Farmer";
}

async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function dedupeRetailers(list) {
  const source = Array.isArray(list) ? list : Array.isArray(list?.content) ? list.content : [];
  const seen = new Set();
  return source.filter((retailer) => {
    const key =
      String(retailer?.email ?? "").trim().toLowerCase() ||
      (retailer?.id != null ? `id:${retailer.id}` : "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getRetailerLabel(retailer) {
  return retailer?.name?.trim() || retailer?.email?.trim() || `Retailer #${retailer?.id ?? ""}`;
}

function getFeedbackName(feedback) {
  return (
    feedback?.consumerName?.trim?.() ||
    feedback?.name?.trim?.() ||
    feedback?.userName?.trim?.() ||
    "Verified consumer"
  );
}

function getFeedbackEmail(feedback) {
  return (
    feedback?.consumerEmail?.trim?.() ||
    feedback?.email?.trim?.() ||
    feedback?.userEmail?.trim?.() ||
    ""
  );
}

function getInitials(name, email) {
  const source = name && name !== "Verified consumer" ? name : email || "VC";
  const words = source
    .replace(/@.*/, "")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function ProductBannerImage({ product }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const imagePath = getProductImagePath(product);
  const sources = [getProductImageUrl(product), resolveAssetUrl(imagePath)].filter(Boolean);
  const imageUrl = sources[sourceIndex];

  if (!imageUrl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-emerald-900/35 text-sm font-bold text-emerald-100">
        FarmChainX Verified Produce
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={product.cropName || "Verified product"}
      className="h-full w-full object-cover"
      onError={() => {
        if (sourceIndex < sources.length - 1) {
          setSourceIndex((value) => value + 1);
        } else {
          setSourceIndex(-1);
        }
      }}
    />
  );
}

function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((number) => (
        <button
          key={number}
          type="button"
          className={`border-0 bg-transparent p-0 text-3xl transition hover:scale-110 ${
            (hovered || value) >= number ? "text-amber-500" : "text-slate-200"
          }`}
          onMouseEnter={() => setHovered(number)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(number)}
          aria-label={`Rate ${number} star${number > 1 ? "s" : ""}`}
        >
          <Star size={27} fill="currentColor" strokeWidth={1.8} />
        </button>
      ))}
    </div>
  );
}

function RoleIcon({ role, size = 20 }) {
  if (role === "Farmer") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a9 9 0 0 1 9 9c0 4.5-3 8.5-9 11C6 20.5 3 16.5 3 11a9 9 0 0 1 9-9z" />
        <path d="M12 7v10M8 9l4-2 4 2" />
      </svg>
    );
  }
  if (role === "Distributor") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="3" width="15" height="13" rx="2" />
        <path d="M16 8h4l3 5v3h-7V8z" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    );
  }
  if (role === "Retailer") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

const ROLE_CLASSES = {
  Farmer: {
    dot: "border-emerald-300 bg-emerald-50 text-emerald-600",
    chip: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  Distributor: {
    dot: "border-blue-300 bg-blue-50 text-blue-600",
    chip: "border-blue-300 bg-blue-50 text-blue-800",
  },
  Retailer: {
    dot: "border-violet-300 bg-fuchsia-50 text-violet-600",
    chip: "border-violet-300 bg-fuchsia-50 text-violet-800",
  },
  default: {
    dot: "border-slate-300 bg-slate-50 text-slate-500",
    chip: "border-slate-300 bg-slate-50 text-slate-600",
  },
};

function StatCard({ icon: Icon, tone, label, value, sub, small = false }) {
  const toneClass = {
    green: "border-emerald-300 bg-emerald-50 text-emerald-700",
    blue: "border-blue-300 bg-blue-50 text-blue-700",
    violet: "border-violet-300 bg-violet-50 text-violet-700",
    amber: "border-amber-300 bg-amber-50 text-amber-700",
  }[tone];

  return (
    <div className={`rounded-[14px] border px-4 py-3 ${toneClass}`}>
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white/70">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
        <p className={`${small ? "text-sm" : "text-lg"} truncate font-bold text-slate-900`}>{value}</p>
        {sub ? <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">{sub}</p> : null}
      </div>
    </div>
  );
}

function SectionHeader({ icon: Icon, tone, title, sub }) {
  const toneClass = {
    indigo: "bg-indigo-50 text-indigo-700",
    amber: "bg-amber-50 text-amber-700",
    orange: "bg-orange-50 text-orange-700",
  }[tone];

  return (
    <div className="mb-4 flex items-start gap-3 border-b border-slate-100 pb-4">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${toneClass}`}>
        <Icon size={18} />
      </div>
      <div>
        <h2 className="m-0 text-[17px] font-bold text-slate-900">{title}</h2>
        {sub ? <p className="m-0 text-xs font-medium text-slate-400">{sub}</p> : null}
      </div>
    </div>
  );
}

export default function VerifyProduct() {
  const { uuid } = useParams();
  const storedUser = getStoredUser();
  const token = getStoredToken();
  const jwtPayload = useMemo(() => decodeJwtPayload(token), [token]);
  const normalizedRole = extractUserRole(storedUser);
  const userRole = mapRoleName(normalizedRole);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [retailers, setRetailers] = useState([]);
  const [retailersLoading, setRetailersLoading] = useState(false);
  const [retailersError, setRetailersError] = useState("");
  const [selectedRetailerId, setSelectedRetailerId] = useState(null);
  const [displayLocation, setDisplayLocation] = useState("");
  const [rawFarmLocation, setRawFarmLocation] = useState("");
  const [locationLookupLoading, setLocationLookupLoading] = useState(false);
  const [mode, setMode] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [consumerCanGiveFeedback, setConsumerCanGiveFeedback] = useState(false);
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState("");

  const currentUserId = useMemo(
    () => jwtPayload?.userId ?? jwtPayload?.id ?? jwtPayload?.sub ?? jwtPayload?.user?.id ?? null,
    [jwtPayload],
  );

  const loadFeedbacks = useCallback(async (productId) => {
    if (!productId) return;
    try {
      const response = await fetch(`http://localhost:8080/api/products/${productId}/feedbacks`);
      const data = await readJsonResponse(response);
      if (!response.ok) return;
      setFeedbacks(Array.isArray(data) ? data : []);
    } catch {
      // Feedback is optional for verification.
    }
  }, []);

  const loadRetailers = useCallback(async () => {
    if (!token) return;
    setRetailersLoading(true);
    setRetailersError("");
    try {
      const response = await fetch("http://localhost:8080/api/track/users/retailers", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || "Retailers could not be loaded");
      const myId = currentUserId != null ? Number(currentUserId) : null;
      const nextRetailers = dedupeRetailers(data).filter(
        (retailer) => myId == null || retailer?.id == null || Number(retailer.id) !== myId,
      );
      setRetailers(nextRetailers);
      if (nextRetailers.length === 0) {
        setRetailersError("No retailer accounts are available yet.");
      }
    } catch (error) {
      setRetailersError(error.message || "Retailers could not be loaded");
      setRetailers([]);
    } finally {
      setRetailersLoading(false);
    }
  }, [currentUserId, token]);

  const loadProduct = useCallback(async () => {
    if (!uuid) return;
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`http://localhost:8080/api/verify/${uuid}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await readJsonResponse(response);
      if (!response.ok || !data) throw new Error("Invalid or expired QR code");

      const trackingHistory = Array.isArray(data?.trackingHistory)
        ? [...data.trackingHistory].sort(
            (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
          )
        : [];

      setProduct({ ...data, trackingHistory });
      const nextLocation = data.displayLocation || data.gpsLocation || "";
      setRawFarmLocation(nextLocation);
      setDisplayLocation(nextLocation || "Protected Location");
      setConsumerCanGiveFeedback(userRole === "Consumer" && data.canGiveFeedback === true);
      await loadFeedbacks(data.productId);
    } catch {
      setError("Invalid or expired QR code - Product not found");
    } finally {
      setLoading(false);
    }
  }, [loadFeedbacks, token, userRole, uuid]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  useEffect(() => {
    const coords = parseGpsCoordinates(rawFarmLocation);
    if (!coords) {
      setLocationLookupLoading(false);
      if (rawFarmLocation) setDisplayLocation(rawFarmLocation);
      return undefined;
    }

    const controller = new AbortController();
    setLocationLookupLoading(true);
    setDisplayLocation("Resolving address...");

    async function resolveAddress() {
      try {
        const params = new URLSearchParams({
          format: "jsonv2",
          lat: String(coords.lat),
          lon: String(coords.lon),
          zoom: "14",
          addressdetails: "1",
        });
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
          signal: controller.signal,
        });
        const data = await readJsonResponse(response);

        if (!response.ok || !data?.display_name) {
          throw new Error("Address lookup failed");
        }

        setDisplayLocation(data.display_name);
      } catch {
        if (!controller.signal.aborted) {
          setDisplayLocation(formatCoordinates(coords));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLocationLookupLoading(false);
        }
      }
    }

    resolveAddress();
    return () => controller.abort();
  }, [rawFarmLocation]);

  useEffect(() => {
    if (userRole === "Distributor") loadRetailers();
  }, [loadRetailers, userRole]);

  function latestLog() {
    return product?.trackingHistory?.length
      ? product.trackingHistory[product.trackingHistory.length - 1]
      : null;
  }

  function myIdNum() {
    return currentUserId != null ? Number(currentUserId) : null;
  }

  function isCurrentOwner() {
    const myId = myIdNum();
    const last = latestLog();
    if (!myId || !last) return false;
    return (last.toUserId != null ? Number(last.toUserId) : null) === myId && last.confirmed === true;
  }

  function hasDistributorTakenPossession() {
    return userRole === "Distributor" && isCurrentOwner();
  }

  function showUpdatePossible() {
    const myId = myIdNum();
    const last = latestLog();

    if (userRole === "Distributor") {
      if (!last) return true;
      const to = last.toUserId != null ? Number(last.toUserId) : null;
      const from = last.fromUserId != null ? Number(last.fromUserId) : null;
      const confirmed = last.confirmed === true;
      if (from === null && to === null && !confirmed) return true;
      return to === myId && confirmed && !(to !== null && to !== myId);
    }

    if (userRole === "Retailer") {
      if (!last || !myId) return false;
      const to = last.toUserId != null ? Number(last.toUserId) : null;
      return to === myId && last.fromUserId !== null && last.confirmed !== true;
    }

    return false;
  }

  function openForm(which) {
    if (!showUpdatePossible()) return;
    setMode(which);
    setShowAddForm(true);
    if (which === "handover" && userRole === "Distributor" && retailers.length === 0) loadRetailers();
  }

  function cancelForm() {
    setShowAddForm(false);
    setMode(null);
    setNewLocation("");
    setNewNote("");
    setSelectedRetailerId(null);
  }

  async function submitChainUpdate() {
    if (!showUpdatePossible()) {
      alert("Action not allowed");
      return;
    }
    if (!newLocation.trim()) {
      alert("Location is required");
      return;
    }
    if (mode === "handover" && !selectedRetailerId) {
      alert("Please select a retailer");
      return;
    }
    if (!token) {
      alert("Please log in first");
      return;
    }

    const payload = {
      productId: product.productId,
      location: newLocation.trim(),
      notes: newNote.trim() || undefined,
      ...(mode === "handover" ? { toUserId: selectedRetailerId } : {}),
    };

    try {
      const response = await fetch("http://localhost:8080/api/track/update-chain", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || "Failed");
      alert(data?.message || "Success!");
      cancelForm();
      loadProduct();
    } catch (err) {
      alert(err.message || "Failed");
    }
  }

  async function submitFeedback() {
    if (userRole !== "Consumer") {
      alert("Only consumers can submit feedback.");
      return;
    }
    if (!product?.productId) {
      alert("Product not loaded");
      return;
    }
    if (!consumerCanGiveFeedback) {
      alert("Already submitted feedback.");
      return;
    }
    if (!token) {
      alert("Please log in first");
      return;
    }

    const rating = Number(myRating || 0);
    if (!rating || rating < 1 || rating > 5) {
      alert("Rating must be 1-5");
      return;
    }

    try {
      const response = await fetch(`http://localhost:8080/api/products/${product.productId}/feedback`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: (myComment || "").trim() }),
      });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || "Failed");
      alert("Thanks for your feedback!");
      setConsumerCanGiveFeedback(false);
      setMyRating(5);
      setMyComment("");
      loadFeedbacks(product.productId);
    } catch (err) {
      alert(err.message || "Failed");
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />
        <p className="m-0 text-xl font-bold text-slate-900">Verifying Product</p>
        <p className="m-0 text-sm text-slate-500">Fetching blockchain records...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-lg shadow-red-100">
          <div className="mx-auto mb-5 flex h-18 w-18 items-center justify-center rounded-full bg-red-50 text-red-600" />
          <h1 className="mb-2 text-2xl font-bold text-red-600">Invalid QR Code</h1>
          <p className="mb-2 text-sm text-slate-700">{error}</p>
          <p className="m-0 text-xs text-slate-400">This product is not registered on FarmChainX</p>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const avgRating = feedbacks.length
    ? (feedbacks.reduce((sum, feedback) => sum + Number(feedback.rating || 0), 0) / feedbacks.length).toFixed(1)
    : null;
  const reviewSummary = avgRating
    ? `Avg. ${avgRating} / 5 - ${feedbacks.length} review${feedbacks.length !== 1 ? "s" : ""}`
    : "";
  const farmCoordinates = parseGpsCoordinates(rawFarmLocation);

  return (
    <div className="min-h-screen bg-[#f8faf8] px-5 py-10 font-['DM_Sans','Segoe_UI',sans-serif] text-slate-900 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="relative overflow-hidden rounded-[28px] border border-white/40 bg-gradient-to-br from-emerald-950 via-emerald-700 to-teal-700 text-white shadow-[0_26px_70px_rgba(5,46,22,0.24)]">
          <div className="relative m-3 mb-0 h-44 overflow-hidden rounded-[22px] border border-white/10 sm:h-56">
            <ProductBannerImage product={product} />
            <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/72 via-emerald-950/14 to-transparent" />
          </div>
          <div className="pointer-events-none absolute -right-16 top-24 h-52 w-52 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-10 right-16 h-32 w-32 rounded-full bg-white/5" />
          <div className="relative z-10 px-6 pb-8 pt-6 sm:px-10">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold text-white">
                <ShieldCheck className="mr-1.5" size={13} />
                Blockchain Verified
              </span>
            </div>
            <h1 className="mb-3 text-[clamp(2.1rem,4vw,3.2rem)] font-bold leading-tight tracking-normal text-white">
              {product.cropName}
            </h1>
            <div className="flex flex-wrap gap-4 text-sm font-semibold text-white/75">
              <span>Harvested {formatDate(product.harvestDate, { dateOnly: true })}</span>
              {product.expiryDate ? <span>Expires {formatDate(product.expiryDate, { dateOnly: true })}</span> : null}
              <span>{product.farmerName || "FarmChainX Farmer"}</span>
            </div>
          </div>
        </header>

        <main className="mt-6 flex flex-col gap-4 pb-16">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard
              icon={Sprout}
              tone="green"
              label="Crop"
              value={fieldValue(product.cropName)}
            />
            <StatCard
              icon={CalendarDays}
              tone="blue"
              label="Manufactured date"
              value={product.harvestDate ? formatDate(product.harvestDate, { dateOnly: true }) : "Not provided"}
              small
            />
            <StatCard
              icon={CalendarX}
              tone="amber"
              label="Expiry date"
              value={product.expiryDate ? formatDate(product.expiryDate, { dateOnly: true }) : "Not provided"}
              small
            />
            <StatCard
              icon={Layers}
              tone="violet"
              label="Soil type"
              value={fieldValue(product.soilType)}
              small
            />
            <StatCard
              icon={FlaskConical}
              tone="green"
              label="Pesticides used"
              value={fieldValue(product.pesticides, "None listed")}
              small
            />
            <StatCard
              icon={MapPin}
              tone="blue"
              label="Farm origin"
              value={displayLocation || "Protected"}
              sub={farmCoordinates && !locationLookupLoading ? formatCoordinates(farmCoordinates) : ""}
              small
            />
          </div>

        <div className="flex flex-wrap items-center rounded-[14px] border border-emerald-300 bg-gradient-to-br from-emerald-50 to-green-50 px-5 py-3 text-xs font-bold text-emerald-900">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> Tamper-proof</span>
          <span className="mx-3 h-4 w-px bg-emerald-300" />
          <span className="inline-flex items-center gap-1.5"><Link2 size={14} /> Immutable record</span>
          <span className="mx-3 h-4 w-px bg-emerald-300" />
          <span className="inline-flex items-center gap-1.5"><Eye size={14} /> Full traceability</span>
          <span className="mx-3 h-4 w-px bg-emerald-300" />
          <span className="inline-flex items-center gap-1.5"><BadgeCheck size={14} /> FarmChainX verified</span>
        </div>

        <section className="rounded-[18px] border border-slate-200 bg-white p-5 sm:p-6">
          <SectionHeader
            icon={Map}
            tone="indigo"
            title="Supply chain journey"
            sub={`${(product.trackingHistory || []).length} checkpoint${(product.trackingHistory || []).length !== 1 ? "s" : ""} recorded`}
          />

          {(product.trackingHistory || []).length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-sm font-medium text-slate-400">
              No tracking history recorded yet.
            </div>
          ) : (
            <div className="flex flex-col">
              {(product.trackingHistory || []).map((log, index) => {
                const actor = actorFromLog(log);
                const roleClass = ROLE_CLASSES[actor] || ROLE_CLASSES.default;
                const isLast = index === product.trackingHistory.length - 1;

                return (
                  <div key={`${log.id ?? "log"}-${index}`} className="flex gap-4">
                    <div className="flex shrink-0 flex-col items-center">
                      <div className={`z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 ${roleClass.dot}`}>
                        <RoleIcon role={actor} size={16} />
                      </div>
                      {!isLast ? <div className="my-1 w-0.5 flex-1 rounded bg-gradient-to-b from-slate-200 to-slate-100" /> : null}
                    </div>

                    <div className={`mb-4 flex-1 rounded-[14px] border p-4 transition hover:shadow-md ${isLast ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-[#fafafa]"}`}>
                      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                        <p className="m-0 text-sm font-bold text-slate-900">{log.location || "Farm Origin"}</p>
                        {log.confirmed ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-700">Confirmed</span>
                        ) : null}
                      </div>
                      <p className="mb-2 text-xs font-medium text-slate-400">{formatDate(log.timestamp)}</p>
                      {log.notes ? <p className="mb-3 text-sm leading-6 text-slate-600">{log.notes}</p> : null}
                      <div className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${roleClass.chip}`}>
                        <RoleIcon role={actor} size={13} />
                        {actor}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-[18px] border border-slate-200 bg-white p-5 sm:p-6">
          <SectionHeader
            icon={Star}
            tone="amber"
            title="Consumer reviews"
            sub={reviewSummary}
          />

          {feedbacks.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-sm font-medium text-slate-400">
              No reviews yet - be the first!
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {feedbacks.map((feedback, index) => {
                const reviewerName = getFeedbackName(feedback);
                const reviewerEmail = getFeedbackEmail(feedback);

                return (
                  <div key={`${feedback.id ?? feedback.consumerId ?? "fb"}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-amber-200">
                    <div className="mb-3 flex flex-wrap items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-300 to-emerald-600 text-sm font-extrabold text-white">
                        {getInitials(reviewerName, reviewerEmail)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-sm font-bold text-slate-900">{reviewerName}</p>
                        <p className="m-0 truncate text-xs text-slate-400">
                          {reviewerEmail || "Email not available"}
                        </p>
                        <p className="m-0 mt-1 text-xs text-slate-400">{formatDate(feedback.createdAt, { dateOnly: true })}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-amber-200 bg-white px-2.5 py-1">
                        {[1, 2, 3, 4, 5].map((number) => (
                          <Star
                            key={number}
                            size={14}
                            fill="currentColor"
                            strokeWidth={1.7}
                            className={number <= Number(feedback.rating) ? "text-amber-500" : "text-slate-200"}
                          />
                        ))}
                      </div>
                    </div>
                    {feedback.comment ? <p className="m-0 text-sm italic leading-6 text-slate-600">"{feedback.comment}"</p> : null}
                  </div>
                );
              })}
            </div>
          )}

          {userRole === "Consumer" && !consumerCanGiveFeedback ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
              You've already reviewed this product
            </div>
          ) : null}

          {userRole === "Consumer" && consumerCanGiveFeedback ? (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <h3 className="mb-4 border-b border-emerald-100 pb-3 text-lg font-bold text-slate-900">Leave Your Review</h3>
              <div className="mb-4">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Your Rating</label>
                <StarRating value={myRating} onChange={setMyRating} />
              </div>
              <div className="mb-4">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Your Comment</label>
                <textarea
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  rows="3"
                  value={myComment}
                  onChange={(event) => setMyComment(event.target.value)}
                  placeholder="Share your experience with this product..."
                />
              </div>
              <button type="button" className="rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" onClick={submitFeedback}>
                Submit Review
              </button>
            </div>
          ) : null}
        </section>

        {showUpdatePossible() ? (
          <section className="rounded-[18px] border border-orange-200 bg-white p-5 sm:p-6">
            <SectionHeader icon={ClipboardCheck} tone="orange" title="Chain actions" sub="Update the supply chain record" />

            <div className="flex flex-wrap gap-3">
              {userRole === "Distributor" && !hasDistributorTakenPossession() ? (
                <button type="button" className="rounded-xl bg-gradient-to-br from-orange-600 to-amber-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5" onClick={() => openForm("update")}>
                  Confirm Receipt from Farmer
                </button>
              ) : null}
              {userRole === "Distributor" && hasDistributorTakenPossession() ? (
                <>
                  <button type="button" className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-emerald-700" onClick={() => openForm("update")}>
                    Add Tracking Update
                  </button>
                  <button type="button" className="rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5" onClick={() => openForm("handover")}>
                    Handover to Retailer
                  </button>
                </>
              ) : null}
              {userRole === "Retailer" ? (
                <button type="button" className="rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5" onClick={() => openForm("update")}>
                  Confirm Receipt
                </button>
              ) : null}
            </div>

            {showAddForm ? (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <h3 className="mb-4 border-b border-slate-200 pb-3 text-lg font-bold text-slate-900">
                  {mode === "handover" ? "Handover to Retailer" : userRole === "Retailer" ? "Confirm Receipt" : "Add Tracking Update"}
                </h3>
                {mode === "handover" ? (
                  <div className="mb-5 rounded-2xl border border-emerald-100 bg-white p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">Select Retailer</label>
                        <p className="m-0 mt-1 text-xs font-medium text-slate-400">Choose the receiving retailer for this product.</p>
                      </div>
                      <button
                        type="button"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-white"
                        onClick={loadRetailers}
                        disabled={retailersLoading}
                      >
                        {retailersLoading ? "Loading..." : "Refresh"}
                      </button>
                    </div>

                    {retailersLoading ? (
                      <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-4 text-sm font-semibold text-emerald-800">
                        Loading retailer accounts...
                      </div>
                    ) : null}

                    {!retailersLoading && retailersError ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                        {retailersError}
                      </div>
                    ) : null}

                    {!retailersLoading && retailers.length > 0 ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {retailers.map((retailer) => {
                          const selected = Number(selectedRetailerId) === Number(retailer.id);
                          return (
                            <button
                              key={retailer.id}
                              type="button"
                              className={`min-h-[86px] rounded-2xl border p-4 text-left transition ${
                                selected
                                  ? "border-emerald-500 bg-emerald-50 shadow-sm"
                                  : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/40"
                              }`}
                              onClick={() => setSelectedRetailerId(Number(retailer.id))}
                            >
                              <span className="block text-sm font-bold text-slate-900">{getRetailerLabel(retailer)}</span>
                              <span className="mt-1 block truncate text-xs font-medium text-slate-500">{retailer.email || "No email saved"}</span>
                              <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                selected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
                              }`}>
                                {selected ? "Selected" : `Retailer #${retailer.id}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <div className="mb-4">
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Location / Action</label>
                  <input className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" value={newLocation} onChange={(event) => setNewLocation(event.target.value)} placeholder="e.g. Warehouse, In Transit, Store Display" />
                </div>
                <div className="mb-4">
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">Notes <span className="font-normal text-slate-400">(optional)</span></label>
                  <textarea className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100" rows="3" value={newNote} onChange={(event) => setNewNote(event.target.value)} placeholder="Extra details about this step..." />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50" disabled={mode === "handover" && !selectedRetailerId} onClick={submitChainUpdate}>
                    {mode === "handover" ? "Complete Handover" : userRole === "Retailer" ? "Confirm Receipt" : "Update Chain"}
                  </button>
                  <button type="button" className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50" onClick={cancelForm}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}

        {!showUpdatePossible() && (userRole === "Distributor" || userRole === "Retailer") ? (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 px-5 py-4 text-sky-800">
            <p className="mb-1 text-sm font-bold">All Actions Completed</p>
            <p className="m-0 text-sm text-sky-600">
              {userRole === "Distributor"
                ? "You already handed over this product to a retailer."
                : "You already confirmed receipt of this product."}
            </p>
          </div>
        ) : null}
      </main>
      </div>
    </div>
  );
}

