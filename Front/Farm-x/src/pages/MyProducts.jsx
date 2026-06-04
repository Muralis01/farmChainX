import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Hash,
  ImageOff,
  Leaf,
  PackageCheck,
  QrCode,
  ShieldCheck,
  TrendingUp,
  Trash2,
  Upload,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import { extractUserRole, getDashboardPath, getStoredToken, getStoredUser } from "../utils/auth";

function formatDate(date) {
  if (!date) return "Unknown date";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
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
  return (
    product?.imagePath ||
    product?.imageUrl ||
    product?.image ||
    product?.productImage ||
    ""
  );
}

function getProductQrPath(product) {
  return (
    product?.qrCodePath ||
    product?.qrPath ||
    product?.qrCodeUrl ||
    product?.qrUrl ||
    ""
  );
}

function getQrPreviewUrl(product) {
  return `http://localhost:8080/api/products/${product.id}/qrcode/download`;
}

function getProductImageUrl(product) {
  return `http://localhost:8080/api/products/${product.id}/image`;
}

function generateFilename(product) {
  const cleanName = (product.cropName || "Product")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `QR_${cleanName}_${product.id}.png`;
}

async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

const CARD_PALETTES = [
  { from: "#1f7a45", via: "#2e7d32", accent: "#22c55e", light: "#dcfce7" },
  { from: "#0f766e", via: "#14b8a6", accent: "#2dd4bf", light: "#ccfbf1" },
  { from: "#166534", via: "#059669", accent: "#34d399", light: "#d1fae5" },
  { from: "#2563eb", via: "#0f766e", accent: "#60a5fa", light: "#dbeafe" },
];

function ProductImage({ product, imagePath }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const fallbackUrl = resolveAssetUrl(imagePath);
  const sources = [getProductImageUrl(product), fallbackUrl].filter(Boolean);
  const imageUrl = sources[sourceIndex];

  if (!imagePath || !imageUrl || sourceIndex < 0) {
    return (
      <div className="myp-img-placeholder flex h-full w-full items-center justify-center text-white/45">
        <ImageOff size={48} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={product.cropName || "Product"}
      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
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

function QrImage({ product, qrPath }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const fallbackUrl = resolveAssetUrl(qrPath);
  const sources = [getQrPreviewUrl(product), fallbackUrl].filter(Boolean);
  const imageUrl = sources[sourceIndex];

  if (!imageUrl) return null;

  return (
    <img
      src={imageUrl}
      alt={`${product.cropName || "Product"} QR code`}
      className="mx-auto w-full max-w-[140px] rounded-xl"
      onError={() => {
        if (sourceIndex < sources.length - 1) {
          setSourceIndex((value) => value + 1);
        }
      }}
    />
  );
}

function StatPill({ icon, label, value, color }) {
  const IconComponent = icon;

  return (
    <div className="myp-stat-pill" style={{ "--pill-color": color }}>
      <div className="myp-stat-icon">
        <IconComponent size={18} />
      </div>
      <div>
        <p className="myp-stat-label">{label}</p>
        <p className="myp-stat-value">{value}</p>
      </div>
    </div>
  );
}

function InfoChip({ icon, label, value, accent }) {
  const IconComponent = icon;

  return (
    <div className="myp-info-chip" style={{ "--chip-accent": accent }}>
      <div className="myp-chip-label">
        <IconComponent size={13} />
        <span>{label}</span>
      </div>
      <p className="myp-chip-value">{value}</p>
    </div>
  );
}

export default function MyProducts() {
  const navigate = useNavigate();
  const storedUser = getStoredUser();
  const token = getStoredToken();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retryMessage, setRetryMessage] = useState("");
  const [page, setPage] = useState(0);
  const [size] = useState(9);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [activeQrProductId, setActiveQrProductId] = useState(null);
  const [visibleCards, setVisibleCards] = useState(new Set());

  const userRole = extractUserRole(storedUser);

  const load = useCallback(async (nextPage = 0) => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setRetryMessage("");

    for (let attempt = 0; attempt <= 3; attempt += 1) {
      try {
        const response = await fetch(
          `http://localhost:8080/api/products/my?page=${nextPage}&size=${size}&sort=id,desc`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );
        const data = await readJsonResponse(response);

        if (!response.ok) {
          throw new Error(data?.error || data?.message || "Failed to load products");
        }

        setProducts(data?.content || []);
        setPage(data?.number || 0);
        setTotalPages(data?.totalPages || 1);
        setTotalItems(data?.totalElements || (data?.content || []).length);
        setRetryMessage("");
        setLoading(false);
        return;
      } catch {
        if (attempt === 3) {
          setRetryMessage("");
          setLoading(false);
          alert("Failed to load products.");
          return;
        }

        setRetryMessage(`Reconnecting... (Attempt ${attempt + 1} of 3)`);
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
    }
  }, [size, token]);

  useEffect(() => {
    load(0);
  }, [load]);

  useEffect(() => {
    if (!loading && products.length) {
      const timeouts = [];
      setVisibleCards(new Set());

      products.forEach((product, index) => {
        const timeoutId = window.setTimeout(() => {
          setVisibleCards((current) => new Set([...current, product.id]));
        }, index * 80);
        timeouts.push(timeoutId);
      });

      return () => timeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
    }

    return undefined;
  }, [loading, products]);

  if (!storedUser) return <Navigate to="/login/farmer" replace />;
  if (userRole !== "FARMER") return <Navigate to={getDashboardPath(userRole)} replace />;

  function nextPage() {
    if (page < totalPages - 1) load(page + 1);
  }

  function prevPage() {
    if (page > 0) load(page - 1);
  }

  function toggleQr(id) {
    setActiveQrProductId((current) => (current === id ? null : id));
  }

  function showToast(filename, color) {
    const toast = document.createElement("div");
    toast.className = "myp-toast";
    toast.style.setProperty("--toast-color", color);
    toast.innerHTML = `
      <div class="myp-toast-inner">
        <span class="myp-toast-dot"></span>
        <div>
          <p class="myp-toast-title">Download ready</p>
          <p class="myp-toast-sub">${filename}</p>
        </div>
      </div>
    `;
    document.body.appendChild(toast);
    window.requestAnimationFrame(() => toast.classList.add("myp-toast--in"));
    window.setTimeout(() => {
      toast.classList.remove("myp-toast--in");
      window.setTimeout(() => toast.remove(), 400);
    }, 3000);
  }

  async function downloadBlob(url, filename, color) {
    const response = await fetch(url, {
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : undefined,
    });

    if (!response.ok) {
      throw new Error("Download failed");
    }

    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
    showToast(filename, color);
  }

  async function generateQr(id) {
    if (!token) {
      alert("Please log in first");
      return;
    }

    try {
      const response = await fetch(`http://localhost:8080/api/products/${id}/qrcode`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });
      const data = await readJsonResponse(response);

      if (!response.ok) {
        throw new Error(data?.message || data?.error || "Failed to generate QR");
      }

      const product = products.find((item) => item.id === id);
      await downloadBlob(
        `http://localhost:8080/api/products/${id}/qrcode/download`,
        generateFilename(product || { id, cropName: "Product" }),
        "#059669",
      );
      await load(page);
      setActiveQrProductId(id);
    } catch (error) {
      alert(error.message || "Failed to generate QR");
    }
  }

  async function downloadQr(id) {
    const product = products.find((item) => item.id === id);
    if (!getProductQrPath(product)) return;

    try {
      await downloadBlob(
        `http://localhost:8080/api/products/${id}/qrcode/download`,
        generateFilename(product),
        "#0f766e",
      );
    } catch (error) {
      alert(error.message || "Failed to download QR");
    }
  }

  function viewQr(product) {
    window.open(getQrPreviewUrl(product), "_blank", "noopener,noreferrer");
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product? This is allowed only before the product leaves your hands.")) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8080/api/products/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await readJsonResponse(response);

      if (!response.ok) {
        throw new Error(data?.error || data?.message || "Failed to delete product");
      }

      setActiveQrProductId((current) => (current === id ? null : current));
      await load(page);
    } catch (error) {
      alert(error.message || "Failed to delete product");
    }
  }

  const activeQrProduct = products.find((product) => product.id === activeQrProductId);
  const activeQrPath = getProductQrPath(activeQrProduct);

  return (
    <>
      <style>{`
        .myp-root {
          min-height: 100vh;
          background: linear-gradient(135deg, #f8fdf8 0%, #e8f5e8 100%);
          font-family: "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          padding: 2.5rem 1.25rem 4.5rem;
          color: #0f172a;
        }

        .myp-hero {
          position: relative;
          overflow: hidden;
          border-radius: 28px;
          margin-bottom: 2.25rem;
          background:
            linear-gradient(135deg, rgba(5, 46, 22, 0.95), rgba(31, 122, 69, 0.92) 54%, rgba(15, 118, 110, 0.92)),
            radial-gradient(circle at 85% 18%, rgba(255, 255, 255, 0.24), transparent 34%);
          border: 1px solid rgba(255, 255, 255, 0.38);
          padding: 2.75rem 2.5rem;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 2rem;
          box-shadow: 0 26px 70px rgba(5, 46, 22, 0.24);
        }

        .myp-hero::before {
          content: "";
          position: absolute;
          inset: 0;
          background:
            linear-gradient(120deg, rgba(255, 255, 255, 0.14), transparent 42%),
            radial-gradient(circle at 88% 12%, rgba(220, 252, 231, 0.28) 0 120px, transparent 121px),
            radial-gradient(circle at 8% 100%, rgba(45, 212, 191, 0.2) 0 150px, transparent 151px);
          pointer-events: none;
        }

        .myp-hero::after {
          content: "";
          position: absolute;
          inset: auto 28px 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent);
        }

        .myp-hero > * {
          position: relative;
          z-index: 1;
        }

        .myp-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.28);
          color: #dcfce7;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 5px 12px;
          border-radius: 99px;
          margin-bottom: 12px;
        }

        .myp-hero h1 {
          background: linear-gradient(135deg, #ffffff 0%, #dcfce7 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          font-size: clamp(2.25rem, 4vw, 3.45rem);
          font-weight: 700;
          color: #ffffff;
          line-height: 1.05;
          margin: 0 0 14px;
          letter-spacing: 0;
        }

        .myp-hero p {
          color: rgba(255, 255, 255, 0.82);
          font-size: 1.05rem;
          line-height: 1.6;
          max-width: 620px;
          margin: 0;
        }

        .myp-stats {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .myp-stat-pill {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.26);
          border-radius: 18px;
          padding: 16px 20px;
          min-width: 160px;
          color: #ffffff;
          box-shadow: 0 14px 30px rgba(5, 46, 22, 0.16);
          backdrop-filter: blur(12px);
        }

        .myp-stat-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.18);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          flex-shrink: 0;
        }

        .myp-stat-label {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: rgba(255, 255, 255, 0.68);
          margin: 0 0 2px;
        }

        .myp-stat-value {
          font-size: 1.7rem;
          font-weight: 700;
          color: #ffffff;
          margin: 0;
          line-height: 1;
        }

        .myp-grid {
          display: grid;
          gap: 1.5rem;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
        }

        .myp-card {
          position: relative;
          border-radius: 22px;
          overflow: hidden;
          background: #fff;
          box-shadow: 0 16px 42px rgba(15, 23, 42, 0.1);
          border: 1px solid rgba(220, 239, 224, 0.95);
          transition: transform 0.3s cubic-bezier(.34,1.56,.64,1), box-shadow 0.3s ease, border-color 0.3s, opacity 0.4s ease;
          opacity: 0;
          transform: translateY(20px) scale(0.97);
        }

        .myp-card::before {
          content: "";
          position: absolute;
          inset: 0 0 auto;
          height: 5px;
          background: linear-gradient(90deg, var(--card-from), var(--card-accent), var(--card-via));
          z-index: 2;
        }

        .myp-card.myp-card--visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        .myp-card:hover {
          transform: translateY(-8px) scale(1.008);
          box-shadow: 0 28px 60px rgba(15, 23, 42, 0.16);
          border-color: rgba(34, 197, 94, 0.45);
        }

        .myp-card-img {
          position: relative;
          height: 240px;
          overflow: hidden;
        }

        .myp-img-placeholder {
          background: linear-gradient(135deg, var(--card-from), var(--card-via));
        }

        .myp-card-img-overlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(to top, rgba(5, 46, 22, 0.82) 0%, rgba(5, 46, 22, 0.22) 55%, rgba(5, 46, 22, 0.04) 100%),
            linear-gradient(135deg, rgba(255, 255, 255, 0.1), transparent 40%);
        }

        .myp-card-img-top {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 16px;
          gap: 10px;
        }

        .myp-verified-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255, 255, 255, 0.92);
          border-radius: 99px;
          padding: 7px 12px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #1f7a45;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.16);
          backdrop-filter: blur(10px);
        }

        .myp-card-img-bottom {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding: 18px;
        }

        .myp-crop-name {
          font-size: 1.65rem;
          font-weight: 700;
          color: #fff;
          margin: 0 0 2px;
          text-shadow: 0 2px 8px #0005;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          letter-spacing: 0;
        }

        .myp-ai-score {
          font-size: 13px;
          font-weight: 600;
          color: #ffffffaa;
          margin: 0;
        }

        .myp-ai-score span {
          color: #fff;
          font-weight: 700;
        }

        .myp-card-body {
          padding: 22px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .myp-chips-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .myp-info-chip {
          background: linear-gradient(180deg, #ffffff, #f8fbf9);
          border: 1px solid #e4eee7;
          border-left: 3px solid var(--chip-accent, #4ade80);
          border-radius: 14px;
          padding: 14px 15px;
          transition: background 0.2s;
        }

        .myp-info-chip:hover {
          background: #f1f5f9;
        }

        .myp-chip-label {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #94a3b8;
          margin-bottom: 6px;
        }

        .myp-chip-value {
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin: 0;
        }

        .myp-qr-panel {
          border-radius: 16px;
          border: 1.5px solid #cfe8d2;
          background:
            linear-gradient(135deg, rgba(240, 253, 244, 0.9), #ffffff),
            radial-gradient(circle at 100% 0%, rgba(34, 197, 94, 0.13), transparent 36%);
          padding: 16px;
          transition: border-color 0.2s;
        }

        .myp-qr-panel:hover {
          border-color: #bbf7d0;
        }

        .myp-qr-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .myp-qr-icon {
          width: 50px;
          height: 50px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .myp-qr-info {
          min-width: 0;
          flex: 1;
        }

        .myp-qr-title {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 2px;
        }

        .myp-qr-sub {
          font-size: 13px;
          color: #64748b;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .myp-toggle-btn {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: 1.5px solid #dcfce7;
          background: #fff;
          color: #059669;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.2s, color 0.2s, transform 0.2s;
          flex-shrink: 0;
        }

        .myp-toggle-btn:hover {
          background: #059669;
          color: #fff;
        }

        .myp-toggle-btn svg {
          transition: transform 0.3s;
        }

        .myp-toggle-btn.myp-toggle-btn--open svg {
          transform: rotate(180deg);
        }

        .myp-gen-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: none;
          border-radius: 10px;
          padding: 12px 16px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.15s;
          background: linear-gradient(135deg, #1f7a45, #2e7d32);
          color: #fff;
          flex-shrink: 0;
          box-shadow: 0 4px 12px #0f172a20;
        }

        .myp-gen-btn:hover {
          opacity: 0.9;
          transform: scale(1.04);
        }

        .myp-delete-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          width: 100%;
          border: 1.5px solid #fecaca;
          border-radius: 14px;
          background: #fff1f2;
          color: #be123c;
          padding: 12px 14px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.2s, transform 0.2s, border-color 0.2s;
        }

        .myp-delete-btn:hover {
          background: #ffe4e6;
          border-color: #fda4af;
          transform: translateY(-1px);
        }

        .myp-loader {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #fff;
          border-radius: 24px;
          border: 1.5px solid #e2e8f0;
          padding: 5rem 2rem;
          gap: 1rem;
        }

        .myp-spinner-ring {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          border: 4px solid #dcfce7;
          border-top-color: #16a34a;
          animation: myp-spin 0.8s linear infinite;
        }

        @keyframes myp-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .myp-loader p {
          font-weight: 700;
          color: #64748b;
          font-size: 0.875rem;
          margin: 0;
        }

        .myp-empty {
          border-radius: 24px;
          border: 2px dashed #bbf7d0;
          background: #fff;
          padding: 4rem 2rem;
          text-align: center;
        }

        .myp-empty-icon {
          width: 88px;
          height: 88px;
          border-radius: 24px;
          background: linear-gradient(135deg, #1f7a45, #2e7d32);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 1.5rem;
          color: #4ade80;
          box-shadow: 0 12px 32px rgba(31, 122, 69, 0.18);
        }

        .myp-empty h3 {
          font-size: 1.55rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 10px;
          letter-spacing: 0;
        }

        .myp-empty p {
          font-size: 0.875rem;
          color: #64748b;
          line-height: 1.6;
          margin: 0 auto 1.5rem;
          max-width: 420px;
        }

        .myp-upload-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: linear-gradient(135deg, #1f7a45, #2e7d32);
          color: #fff;
          border: none;
          border-radius: 14px;
          padding: 13px 28px;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 8px 24px #05296125;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .myp-upload-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 32px #05296135;
        }

        .myp-retry {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #fffbeb;
          border: 1px solid #fde68a;
          border-radius: 14px;
          padding: 14px 18px;
          margin-bottom: 1.5rem;
          font-size: 14px;
          font-weight: 600;
          color: #92400e;
        }

        .myp-pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 1rem;
          background: #fff;
          border-radius: 20px;
          border: 1.5px solid #e2e8f0;
          padding: 16px 20px;
          margin-top: 2rem;
          box-shadow: 0 2px 8px #0f172a08;
        }

        .myp-page-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: none;
          border-radius: 12px;
          padding: 10px 20px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .myp-page-btn--prev {
          background: #f1f5f9;
          color: #475569;
        }

        .myp-page-btn--prev:hover:not(:disabled) {
          background: #e2e8f0;
        }

        .myp-page-btn--next {
          background: linear-gradient(135deg, #1f7a45, #2e7d32);
          color: #fff;
          box-shadow: 0 4px 12px #05296120;
        }

        .myp-page-btn--next:hover:not(:disabled) {
          box-shadow: 0 8px 20px #05296130;
          transform: translateY(-1px);
        }

        .myp-page-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
          transform: none;
        }

        .myp-page-info {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          color: #64748b;
          font-weight: 700;
        }

        .myp-page-num {
          background: linear-gradient(135deg, #f0fdf4, #dcfce7);
          border: 1.5px solid #bbf7d0;
          color: #15803d;
          font-weight: 700;
          font-size: 15px;
          border-radius: 10px;
          padding: 6px 16px;
        }

        .myp-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 90;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem;
          background: #0f172a55;
          backdrop-filter: blur(6px);
          animation: myp-fade-in 0.2s ease;
        }

        @keyframes myp-fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .myp-modal {
          position: relative;
          background: #fff;
          border-radius: 24px;
          width: 100%;
          max-width: 380px;
          box-shadow: 0 32px 80px #0f172a30;
          animation: myp-slide-up 0.3s cubic-bezier(.34,1.56,.64,1);
          overflow: hidden;
        }

        @keyframes myp-slide-up {
          from {
            transform: translateY(24px) scale(0.96);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }

        .myp-modal-header {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 20px 20px 0;
        }

        .myp-modal-icon {
          width: 56px;
          height: 56px;
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #1f7a45, #2e7d32);
          color: #4ade80;
          flex-shrink: 0;
        }

        .myp-modal-close {
          position: absolute;
          top: 14px;
          right: 14px;
          width: 36px;
          height: 36px;
          border: 1.5px solid #e2e8f0;
          border-radius: 50%;
          background: #fff;
          color: #64748b;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.2s, color 0.2s;
        }

        .myp-modal-close:hover {
          background: #f1f5f9;
          color: #0f172a;
        }

        .myp-modal-title {
          font-size: 1.2rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 2px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .myp-modal-sub {
          font-size: 12px;
          color: #94a3b8;
          font-weight: 700;
          margin: 0;
        }

        .myp-modal-qr-area {
          margin: 18px 20px;
          background: linear-gradient(135deg, #f0fdf4, #f8fafc);
          border-radius: 18px;
          padding: 28px;
          border: 1.5px solid #dcfce7;
        }

        .myp-modal-qr-caption {
          text-align: center;
          font-size: 13px;
          color: #64748b;
          margin: 14px 0 0;
          line-height: 1.5;
          font-weight: 600;
        }

        .myp-modal-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          padding: 0 20px 20px;
        }

        .myp-modal-dl-btn,
        .myp-modal-open-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border-radius: 14px;
          padding: 13px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s, background 0.2s, border-color 0.2s;
        }

        .myp-modal-dl-btn {
          border: none;
          background: linear-gradient(135deg, #1f7a45, #2e7d32);
          color: #fff;
          box-shadow: 0 4px 12px rgba(31, 122, 69, 0.16);
        }

        .myp-modal-dl-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(31, 122, 69, 0.22);
        }

        .myp-modal-open-btn {
          border: 1.5px solid #e2e8f0;
          background: #fff;
          color: #475569;
        }

        .myp-modal-open-btn:hover {
          background: #f8fafc;
          border-color: #cbd5e1;
        }

        .myp-toast {
          position: fixed;
          right: 1rem;
          top: 1rem;
          z-index: 999;
          background: var(--toast-color, #059669);
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 8px 32px #0005;
          transform: translateX(calc(100% + 20px));
          transition: transform 0.35s cubic-bezier(.34,1.56,.64,1);
        }

        .myp-toast--in {
          transform: translateX(0);
        }

        .myp-toast-inner {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 18px;
          color: #fff;
        }

        .myp-toast-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #ffffff80;
          flex-shrink: 0;
        }

        .myp-toast-title {
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 2px;
        }

        .myp-toast-sub {
          font-size: 11px;
          color: #ffffffcc;
          margin: 0;
        }

        .myp-section-label {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 1.25rem;
        }

        .myp-section-label-line {
          height: 2px;
          flex: 1;
          background: linear-gradient(to right, #bbf7d0, transparent);
          border-radius: 99px;
        }

        .myp-section-label-text {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          color: #6b7280;
        }

        @media (max-width: 640px) {
          .myp-hero {
            padding: 1.75rem 1.25rem;
          }

          .myp-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="myp-root">
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div className="myp-hero">
            <div>
              <div className="myp-hero-badge">
                <Leaf size={12} />
                Farmer Inventory
              </div>
              <h1>
                Registered
                <br />
                Products
              </h1>
              <p>
                Manage harvest records, traceability assets, and product QR verification from one clean workspace.
              </p>
            </div>

            <div className="myp-stats">
              <StatPill icon={PackageCheck} label="Total" value={totalItems || 0} color="#059669" />
              <StatPill icon={TrendingUp} label="Listed" value={products.length} color="#0f766e" />
            </div>
          </div>

          {retryMessage ? (
            <div className="myp-retry">
              <AlertTriangle size={18} style={{ color: "#d97706", flexShrink: 0 }} />
              {retryMessage}
            </div>
          ) : null}

          {loading ? (
            <div className="myp-loader">
              <div className="myp-spinner-ring" />
              <p>Loading your products...</p>
            </div>
          ) : null}

          {!loading && products.length === 0 ? (
            <div className="myp-empty">
              <div className="myp-empty-icon">
                <Upload size={36} />
              </div>
              <h3>Upload the Product Grown in Your Farm</h3>
              <p>
                Add your first harvest and turn it into a traceable, QR-verified product for the supply chain.
              </p>
              <button
                type="button"
                className="myp-upload-btn"
                onClick={() => navigate("/products/upload")}
              >
                <Upload size={16} />
                Upload Product
              </button>
            </div>
          ) : null}

          {!loading && products.length > 0 ? (
            <>
              <div className="myp-section-label">
                <div className="myp-section-label-line" />
                <span className="myp-section-label-text">{totalItems} products found</span>
                <div
                  className="myp-section-label-line"
                  style={{ background: "linear-gradient(to left, #bbf7d0, transparent)" }}
                />
              </div>

              <div className="myp-grid">
                {products.map((product, index) => {
                  const palette = CARD_PALETTES[index % CARD_PALETTES.length];
                  const imagePath = getProductImagePath(product);
                  const qrPath = getProductQrPath(product);
                  const qrOpen = activeQrProductId === product.id;
                  const confidence = Number(product.confidenceScore || 0).toFixed(0);
                  const isVisible = visibleCards.has(product.id);

                  return (
                    <article
                      key={product.id}
                      data-product-id={product.id}
                      className={`myp-card group${isVisible ? " myp-card--visible" : ""}`}
                      style={{
                        "--card-from": palette.from,
                        "--card-via": palette.via,
                        "--card-accent": palette.accent,
                        "--card-light": palette.light,
                      }}
                    >
                      <div
                        className="myp-card-img"
                        style={{ background: `linear-gradient(135deg, ${palette.from}, ${palette.via})` }}
                      >
                        <ProductImage product={product} imagePath={imagePath} />
                        <div className="myp-card-img-overlay" />

                        <div className="myp-card-img-top">
                          <div className="myp-verified-badge">
                            <ShieldCheck size={11} />
                            Verified
                          </div>
                        </div>

                        <div className="myp-card-img-bottom">
                          <p className="myp-crop-name">{product.cropName || "Farm Product"}</p>
                          <p className="myp-ai-score">
                            AI confidence <span>{confidence}%</span>
                          </p>
                        </div>
                      </div>

                      <div className="myp-card-body">
                        <div className="myp-chips-grid">
                          <InfoChip
                            icon={CalendarDays}
                            label="Harvest"
                            value={formatDate(product.harvestDate)}
                            accent={palette.accent}
                          />
                          <InfoChip
                            icon={CalendarDays}
                            label="Expires"
                            value={formatDate(product.expiryDate)}
                            accent={palette.via}
                          />
                          <InfoChip
                            icon={UserRound}
                            label="Farmer"
                            value={product.farmer?.name || "You"}
                            accent={palette.accent}
                          />
                          <InfoChip
                            icon={Hash}
                            label="Product ID"
                            value={`#${product.id}`}
                            accent={palette.via}
                          />
                        </div>

                        <div className="myp-qr-panel">
                          <div className="myp-qr-row">
                            <div
                              className="myp-qr-icon"
                              style={{
                                background: qrPath ? palette.light : "#f1f5f9",
                                color: qrPath ? palette.via : "#94a3b8",
                              }}
                            >
                              <QrCode size={24} />
                            </div>
                            <div className="myp-qr-info">
                              <p className="myp-qr-title">QR Verification</p>
                              <p className="myp-qr-sub">
                                {qrPath ? "Ready - reveal when needed." : "Generate a QR for this product."}
                              </p>
                            </div>

                            {qrPath ? (
                              <button
                                type="button"
                                className={`myp-toggle-btn${qrOpen ? " myp-toggle-btn--open" : ""}`}
                                onClick={() => toggleQr(product.id)}
                                aria-label={qrOpen ? "Hide QR" : "Show QR"}
                              >
                                <ChevronDown size={21} />
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="myp-gen-btn"
                                onClick={() => generateQr(product.id)}
                              >
                                <Zap size={15} />
                                Generate
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="myp-delete-btn"
                          onClick={() => deleteProduct(product.id)}
                        >
                          <Trash2 size={15} />
                          Delete product
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : null}

          {!loading && totalPages > 1 ? (
            <div className="myp-pagination">
              <button
                type="button"
                className="myp-page-btn myp-page-btn--prev"
                onClick={prevPage}
                disabled={page === 0}
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <div className="myp-page-info">
                <span>Page</span>
                <span className="myp-page-num">{page + 1}</span>
                <span>of {totalPages}</span>
              </div>

              <button
                type="button"
                className="myp-page-btn myp-page-btn--next"
                onClick={nextPage}
                disabled={page >= totalPages - 1}
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {activeQrProduct && activeQrPath ? (
        <div className="myp-modal-overlay" onClick={() => setActiveQrProductId(null)}>
          <div className="myp-modal" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="myp-modal-close"
              onClick={() => setActiveQrProductId(null)}
              aria-label="Close"
            >
              <X size={16} />
            </button>

            <div className="myp-modal-header">
              <div className="myp-modal-icon">
                <QrCode size={25} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p className="myp-modal-title">{activeQrProduct.cropName || "Product QR"}</p>
                <p className="myp-modal-sub">Product #{activeQrProduct.id}</p>
              </div>
            </div>

            <div className="myp-modal-qr-area">
              <QrImage product={activeQrProduct} qrPath={activeQrPath} />
              <p className="myp-modal-qr-caption">
                Scan to verify product authenticity and traceability.
              </p>
            </div>

            <div className="myp-modal-actions">
              <button
                type="button"
                className="myp-modal-dl-btn"
                onClick={() => downloadQr(activeQrProduct.id)}
              >
                <Download size={15} />
                Download
              </button>
              <button
                type="button"
                className="myp-modal-open-btn"
                onClick={() => viewQr(activeQrProduct)}
              >
                <Eye size={15} />
                Open
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
