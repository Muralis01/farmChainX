import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle,
  ClipboardList,
  QrCode,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { extractUserRole, getDashboardPath, getStoredUser } from "../utils/auth";

function extractVerifyUuid(value) {
  const match = String(value ?? "").trim().match(/(?:verify\/)?([a-f0-9-]{36})/i);
  return match ? match[1] : null;
}

export default function RoleDashboardShell({
  role,
  label,
  title,
  subtitle,
  color,
  icon,
  stats,
  tasks,
  actions = [],
  workflow = [],
  verifyPanel,
  children,
  showWorkspace = true,
}) {
  const navigate = useNavigate();
  const RoleIcon = icon;
  const storedUser = getStoredUser();
  const [requestingAdmin, setRequestingAdmin] = useState(false);
  const [verifyInput, setVerifyInput] = useState("");

  if (!storedUser) {
    return <Navigate to="/login" replace />;
  }

  const userRole = extractUserRole(storedUser);
  const canRequestAdminAccess = userRole !== "CONSUMER";

  if (userRole !== role) {
    return <Navigate to={getDashboardPath(userRole)} replace />;
  }

  async function requestAdminAccess() {
    if (!storedUser?.token || requestingAdmin) return;
    setRequestingAdmin(true);
    try {
      const response = await fetch("http://localhost:8080/api/admin/request-admin", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${storedUser.token}`,
        },
      });
      const data = await response.text();
      if (!response.ok) throw new Error(data || "Request failed");
      alert("Admin access requested!");
    } catch {
      alert("Already requested or you are admin");
    } finally {
      setRequestingAdmin(false);
    }
  }

  function openVerifyFlow() {
    const uuid = extractVerifyUuid(verifyInput);
    if (!uuid) {
      alert("Paste a valid product QR link or UUID.");
      return;
    }
    navigate(`/verify/${uuid}`);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fdf8] to-[#e8f5e8] px-5 py-10 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header
          className="relative mb-9 overflow-hidden rounded-[28px] border border-white/40 px-6 py-8 text-white shadow-[0_26px_70px_rgba(5,46,22,0.24)] sm:px-10"
          style={{
            background: `linear-gradient(135deg, rgba(5,46,22,0.96), ${color} 54%, rgba(15,118,110,0.92))`,
          }}
        >
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.14),transparent_42%)]" />
          <div className="relative z-10 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-100">
                <RoleIcon size={13} />
                {label}
              </div>
              <h1 className="m-0 text-[clamp(2.25rem,4vw,3.55rem)] font-bold leading-tight tracking-normal text-white">
                {title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-white/82">{subtitle}</p>
            </div>

            <div className="grid min-w-[min(100%,420px)] grid-cols-2 gap-3">
              {stats.slice(0, 2).map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-[18px] border border-white/25 bg-white/15 p-4 shadow-lg shadow-emerald-950/10 backdrop-blur">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/18 text-white">
                      <Icon size={18} />
                    </div>
                    <p className="m-0 text-[11px] font-bold uppercase tracking-wide text-white/65">{item.label}</p>
                    <p className="m-0 mt-1 text-2xl font-bold leading-none text-white">{item.value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </header>

        <section className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-center gap-4 rounded-[20px] border border-emerald-100 bg-white p-5 shadow-[0_16px_42px_rgba(15,23,42,0.08)] transition hover:-translate-y-1 hover:shadow-[0_24px_54px_rgba(15,23,42,0.12)]">
                <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-emerald-50" style={{ color }}>
                  <Icon size={24} />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-500">{item.label}</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{item.value}</p>
                </div>
              </div>
            );
          })}
        </section>

        {showWorkspace ? (
          <section className="rounded-[24px] border border-emerald-100 bg-white p-6 shadow-[0_16px_42px_rgba(15,23,42,0.08)] sm:p-8">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Workspace</h2>
                <p className="mt-1 text-sm text-slate-500">Common actions and role-specific handoff flow.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {actions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => navigate(action.to)}
                      className="flex items-center gap-2 rounded-[14px] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5"
                      style={{ background: action.color || color }}
                    >
                      <Icon size={16} />
                      {action.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-6">
                {verifyPanel ? (
                  <div className="rounded-[22px] border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-6">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm">
                        <QrCode size={22} />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{verifyPanel.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-slate-600">{verifyPanel.description}</p>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                      <input
                        type="text"
                        value={verifyInput}
                        onChange={(event) => setVerifyInput(event.target.value)}
                        placeholder="Paste QR URL or product UUID"
                        className="min-w-0 flex-1 rounded-[14px] border border-emerald-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                      />
                      <button
                        type="button"
                        onClick={openVerifyFlow}
                        className="flex items-center justify-center gap-2 rounded-[14px] bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
                      >
                        Open Product
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="rounded-[22px] border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50" style={{ color }}>
                      <ClipboardList size={20} />
                    </div>
                    <h3 className="m-0 text-lg font-bold text-slate-900">Quick tasks</h3>
                  </div>
                  <div className="mt-5 grid gap-3">
                    {tasks.map((task) => (
                      <div
                        key={task}
                        className="flex items-start gap-3 rounded-[14px] border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600"
                      >
                        <CheckCircle size={18} className="mt-1 flex-shrink-0" style={{ color }} />
                        <span>{task}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <aside className="rounded-[22px] bg-slate-950 p-6 text-white shadow-[0_18px_45px_rgba(15,23,42,0.18)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                    <UserRound size={22} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold">Signed in user</p>
                    <p className="truncate text-xs text-slate-400">
                      {storedUser?.email ?? storedUser?.user?.email ?? "Unknown user"}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-3 text-sm leading-6 text-slate-300">
                  {workflow.map((item, index) => (
                    <p key={item}>
                      <span className="font-bold text-white">{index + 1}.</span> {item}
                    </p>
                  ))}
                </div>

                {canRequestAdminAccess ? (
                  <button
                    type="button"
                    onClick={requestAdminAccess}
                    disabled={requestingAdmin}
                    className="mt-7 flex w-full items-center justify-center gap-2 rounded-[14px] border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ShieldCheck size={16} />
                    {requestingAdmin ? "Requesting..." : "Request Admin Access"}
                  </button>
                ) : null}
              </aside>
            </div>
          </section>
        ) : (
          children ? (
            <section className="rounded-[24px] border border-emerald-100 bg-white p-6 shadow-[0_16px_42px_rgba(15,23,42,0.08)] sm:p-8">
              {children}
            </section>
          ) : null
        )}
      </div>
    </div>
  );
}
