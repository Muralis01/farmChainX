import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, Building2, LockKeyhole, Mail, MapPin, Phone, Save, ShieldCheck, UserRound } from "lucide-react";
import {
  extractUserRole,
  getDashboardPath,
  getStoredToken,
  getStoredUser,
  notifyAuthChange,
} from "../utils/auth";

async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export default function Profile() {
  const navigate = useNavigate();
  const storedUser = getStoredUser();
  const token = getStoredToken();
  const userRole = extractUserRole(storedUser);

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phoneNumber: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      if (!token) {
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const response = await fetch("http://localhost:8080/api/users/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await readJsonResponse(response);
        if (!response.ok) throw new Error(data?.error || "Failed to load profile");
        setProfile(data);
        setForm({
          name: data?.name || "",
          phoneNumber: data?.phoneNumber || "",
          address: data?.address || "",
          city: data?.city || "",
          state: data?.state || "",
          pincode: data?.pincode || "",
        });
      } catch (err) {
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [token]);

  if (!storedUser) return <Navigate to="/login" replace />;

  async function saveProfile(event) {
    event.preventDefault();
    if (!token || saving) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("http://localhost:8080/api/users/me", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          phoneNumber: form.phoneNumber.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
        }),
      });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(data?.error || "Failed to update profile");

      setProfile(data);
      setForm({
        name: data?.name || "",
        phoneNumber: data?.phoneNumber || "",
        address: data?.address || "",
        city: data?.city || "",
        state: data?.state || "",
        pincode: data?.pincode || "",
      });
      localStorage.setItem("user", JSON.stringify({
        ...storedUser,
        name: data?.name,
        phoneNumber: data?.phoneNumber,
        address: data?.address,
        city: data?.city,
        state: data?.state,
        pincode: data?.pincode,
      }));
      notifyAuthChange();
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  }

  function handleFieldChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fdf8] to-[#e8f5e8] px-5 py-10 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => navigate(getDashboardPath(userRole))}
          className="mb-5 inline-flex items-center gap-2 rounded-xl border border-emerald-100 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </button>

        <header className="relative overflow-hidden rounded-[28px] border border-white/40 bg-gradient-to-br from-emerald-950 via-emerald-700 to-teal-700 px-6 py-8 text-white shadow-[0_26px_70px_rgba(5,46,22,0.24)] sm:px-10">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.14),transparent_42%)]" />
          <div className="relative z-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-100">
              <UserRound size={13} />
              Account Settings
            </div>
            <h1 className="m-0 text-[clamp(2.1rem,4vw,3.2rem)] font-bold leading-tight tracking-normal">
              Edit Profile
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/82">
              Update your visible account details. Email and role access stay locked for account safety.
            </p>
          </div>
        </header>

        <main className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.72fr]">
          <form onSubmit={saveProfile} className="rounded-[24px] border border-emerald-100 bg-white p-6 shadow-[0_16px_42px_rgba(15,23,42,0.08)] sm:p-8">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <UserRound size={21} />
              </div>
              <div>
                <h2 className="m-0 text-xl font-bold text-slate-900">User details</h2>
                <p className="m-0 mt-1 text-sm text-slate-500">Only editable fields can be changed here.</p>
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-5 text-sm font-semibold text-emerald-800">
                Loading profile...
              </div>
            ) : null}

            {!loading ? (
              <>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Display name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleFieldChange}
                  className="mb-5 w-full rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                  placeholder="Enter your name"
                  maxLength={80}
                />

                <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                  Email address
                </label>
                <div className="mb-5 flex items-center gap-3 rounded-[14px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-500">
                  <Mail size={16} />
                  <span className="min-w-0 flex-1 truncate">{profile?.email || storedUser?.email || "Email unavailable"}</span>
                  <LockKeyhole size={15} />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                      Mobile number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        name="phoneNumber"
                        type="tel"
                        value={form.phoneNumber}
                        onChange={handleFieldChange}
                        className="w-full rounded-[14px] border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                      Pincode
                    </label>
                    <input
                      name="pincode"
                      value={form.pincode}
                      onChange={handleFieldChange}
                      className="w-full rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      placeholder="415612"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                      Address
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-4 text-slate-400" size={16} />
                      <textarea
                        name="address"
                        rows={3}
                        value={form.address}
                        onChange={handleFieldChange}
                        className="w-full resize-y rounded-[14px] border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                        placeholder="House, street, village or business address"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                      City
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        name="city"
                        value={form.city}
                        onChange={handleFieldChange}
                        className="w-full rounded-[14px] border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                        placeholder="Ratnagiri"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                      State
                    </label>
                    <input
                      name="state"
                      value={form.state}
                      onChange={handleFieldChange}
                      className="w-full rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100"
                      placeholder="Maharashtra"
                    />
                  </div>
                </div>

                {error ? (
                  <div className="mb-4 mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                    {error}
                  </div>
                ) : null}

                {message ? (
                  <div className="mb-4 mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
                    {message}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-5 inline-flex items-center gap-2 rounded-[14px] bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </>
            ) : null}
          </form>

          <aside className="rounded-[24px] bg-slate-950 p-6 text-white shadow-[0_18px_45px_rgba(15,23,42,0.18)]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
              <ShieldCheck size={24} />
            </div>
            <h2 className="mb-2 mt-5 text-xl font-bold">Protected fields</h2>
            <p className="text-sm leading-6 text-slate-300">
              Email, roles, and access permissions are not editable from this page. Those details are used for login,
              handover ownership, and admin approval checks.
            </p>
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-400">Current role</p>
              <p className="m-0 text-lg font-bold">{userRole || "USER"}</p>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
