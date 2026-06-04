import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  CircleUserRound,
  LayoutDashboard,
  Home,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  PackagePlus,
  ScanSearch,
  QrCode,
  ShieldCheck,
  Sprout,
  UserRound,
  UserPlus,
  X,
} from "lucide-react";
import {
  clearUserSession,
  extractUserRole,
  getDashboardPath,
  getStoredUser,
  getTokenExpiryMs,
  isTokenExpired,
} from "../utils/auth";

function getInitial(user) {
  const value = user?.name ?? user?.email ?? user?.user?.email ?? "U";
  return value.charAt(0).toUpperCase();
}

export default function AppNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const userMenuRef = useRef(null);
  const [storedUser, setStoredUser] = useState(() => getStoredUser());
  const userRole = extractUserRole(storedUser);
  const isLoggedIn = Boolean(storedUser?.token);
  const isFarmer = userRole === "FARMER";
  const isAdmin = userRole === "ADMIN";
  const userName = storedUser?.name ?? storedUser?.email ?? storedUser?.user?.email ?? "User";

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  function closeMenus() {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }

  useEffect(() => {
    function syncStoredUser() {
      const nextUser = getStoredUser();

      if (nextUser?.token && isTokenExpired(nextUser.token)) {
        clearUserSession();
        setStoredUser(null);
        navigate("/login", { replace: true });
        return;
      }

      setStoredUser(nextUser);
    }

    syncStoredUser();
    window.addEventListener("storage", syncStoredUser);
    window.addEventListener("farmchainx-auth-change", syncStoredUser);
    return () => {
      window.removeEventListener("storage", syncStoredUser);
      window.removeEventListener("farmchainx-auth-change", syncStoredUser);
    };
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!storedUser?.token) return undefined;

    const expiryMs = getTokenExpiryMs(storedUser.token);
    if (!expiryMs) return undefined;

    const delay = Math.max(expiryMs - Date.now(), 0);
    const timeoutId = window.setTimeout(() => {
      clearUserSession();
      setStoredUser(null);
      closeMenus();
      navigate("/login", { replace: true });
    }, delay);

    return () => window.clearTimeout(timeoutId);
  }, [storedUser?.token, navigate]);

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 10);
    }

    function onDocumentClick(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    }

    onScroll();
    window.addEventListener("scroll", onScroll);
    document.addEventListener("click", onDocumentClick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onDocumentClick);
    };
  }, []);

  function logout() {
    clearUserSession();
    setStoredUser(null);
    closeMenus();
    navigate("/login", { replace: true });
  }

  const defaultPath = isLoggedIn ? getDashboardPath(userRole) : "/";

  const mainLinks = [
    { to: defaultPath, label: "Dashboard", icon: LayoutDashboard, authOnly: true },
    { to: "/scanner", label: "Scan QR", icon: QrCode, authOnly: true },
    { to: "/freshness", label: "Freshness", icon: ScanSearch },
    { to: "/products/upload", label: "Upload", icon: PackagePlus, farmerOnly: true },
    // { to: "/products/my", label: "My Products", icon: Leaf, farmerOnly: true },
    { to: "/admin/overview", label: "Admin", icon: ShieldCheck, adminOnly: true },
  ].filter((item) => {
    if (item.publicOnly && isLoggedIn) return false;
    if (item.authOnly && !isLoggedIn) return false;
    if (item.farmerOnly && !isFarmer) return false;
    if (item.adminOnly && !isAdmin) return false;
    return true;
  });

  return (
    <nav
      className={`sticky left-0 top-0 z-50 w-full border-b border-white/15 bg-gradient-to-r from-[#1f7a45] to-[#2e7d32] text-white transition-shadow duration-300 ${
        isScrolled ? "shadow-lg shadow-emerald-950/15" : ""
      }`}
    >
      <div className="mx-auto flex h-[84px] max-w-7xl items-center justify-between px-5 md:px-8 lg:px-10">
        <Link to="/" onClick={closeMenus} className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/20">
            <Sprout size={25} />
          </div>
          <div>
            <p className="text-2xl font-black tracking-tight text-white">FarmChainX</p>
            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-white/75">Traceable Supply</p>
          </div>
        </Link>

        <div className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/10 p-1.5 md:flex">
          {mainLinks.map(({ to, label, icon }) => {
            const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
            const LinkIcon = icon;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition ${
                  active
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-white/85 hover:bg-white/15 hover:text-white"
                }`}
              >
                <LinkIcon size={17} />
                {label}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {!isLoggedIn ? (
            <>
              <Link
                to="/login"
                className="flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold text-white/90 transition hover:bg-white/15 hover:text-white"
              >
                <LogIn size={17} />
                Login
              </Link>
              <Link
                to="/register"
                className="flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-emerald-800 shadow-md shadow-emerald-950/10 transition hover:bg-emerald-50"
              >
                <UserPlus size={17} />
                Register
              </Link>
            </>
          ) : (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((value) => !value)}
                className="flex items-center gap-3 rounded-full border border-white/20 bg-white/10 py-2 pl-2.5 pr-4 text-left transition hover:bg-white/15"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-bold text-emerald-800">
                  {getInitial(storedUser)}
                </div>
                <div className="max-w-36">
                  <p className="truncate text-[15px] font-bold text-white">{userName}</p>
                  <p className="text-xs font-semibold text-white/75">{userRole || "USER"}</p>
                </div>
                <ChevronDown size={15} className="text-white/70" />
              </button>

              {userMenuOpen ? (
                <div className="absolute right-0 z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-2xl shadow-slate-950/10">
                  <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-lime-50 px-4 py-4">
                    <p className="truncate font-semibold text-slate-900">{userName}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {storedUser?.email ?? storedUser?.user?.email}
                    </p>
                  </div>
                  <div className="p-2">
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        navigate("/profile");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <CircleUserRound size={16} />
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeMenus();
                        navigate(defaultPath);
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <UserRound size={16} />
                      Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={logout}
                      className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((value) => !value)}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white md:hidden"
          aria-label="Toggle navigation"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div className="fixed inset-x-4 top-28 z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/10 md:hidden">
          <div className="bg-gradient-to-r from-[#1f7a45] to-[#2e7d32] px-4 py-4 text-white">
            <p className="text-sm font-black">FarmChainX</p>
            <p className="text-xs font-semibold text-white/80">Traceable supply chain tools</p>
          </div>
          <div className="space-y-1 p-3">
            {mainLinks.map(({ to, label, icon }) => {
              const LinkIcon = icon;
              return (
              <Link
                key={to}
                to={to}
                onClick={closeMenus}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800"
              >
                <LinkIcon size={17} />
                {label}
              </Link>
              );
            })}
          </div>
          <div className="border-t border-slate-100 p-3">
            {isLoggedIn ? (
              <>
                <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 font-bold text-white">
                    {getInitial(storedUser)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{userName}</p>
                    <p className="text-xs font-semibold text-emerald-700">{userRole}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    navigate("/profile");
                  }}
                  className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
                >
                  <CircleUserRound size={16} />
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    navigate(defaultPath);
                  }}
                  className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
                >
                  <UserRound size={16} />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/login"
                  onClick={closeMenus}
                  className="rounded-xl border border-emerald-100 px-4 py-3 text-center text-sm font-semibold text-emerald-800"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenus}
                  className="rounded-xl bg-emerald-700 px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </nav>
  );
}
