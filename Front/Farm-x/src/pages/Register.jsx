import { useMemo, useState } from "react";
import { Sprout } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getRoleConfig,
  getRoleLoginPath,
  getRoleRegisterPath,
  REGISTER_ROLES,
} from "../utils/auth";

const initialFormState = {
  name: "",
  email: "",
  phoneNumber: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  password: "",
};

export default function Register() {
  const navigate = useNavigate();
  const { role: roleSlug } = useParams();
  const [form, setForm] = useState(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedRole = useMemo(() => {
    const role = getRoleConfig(roleSlug);
    return role?.registerAllowed ? role : null;
  }, [roleSlug]);

  const isFormValid =
    form.name.trim() &&
    form.email.trim() &&
    form.password.trim().length >= 4 &&
    selectedRole;

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isFormValid || isSubmitting || !selectedRole) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("http://localhost:8080/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          role: selectedRole.key,
        }),
      });

      let data;

      try {
        data = await response.json();
      } catch {
        data = { message: "No response from server" };
      }

      if (!response.ok) {
        throw data;
      }

      alert("Registration successful");
      navigate(getRoleLoginPath(selectedRole.key), { replace: true });
    } catch (error) {
      console.error("REGISTER ERROR:", error);
      alert(error?.message || "Registration failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-sky-50 px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 top-10 h-80 w-80 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="absolute bottom-0 right-[-4rem] h-96 w-96 rounded-full bg-sky-200/30 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-100/40 blur-2xl" />
      </div>

      <div className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-emerald-100 bg-white/95 shadow-xl shadow-emerald-100/50 backdrop-blur-sm lg:grid lg:grid-cols-[1fr_1.1fr]">
        <section className="hidden border-r border-emerald-100 bg-gradient-to-b from-white via-emerald-50 to-sky-100 px-12 py-14 lg:flex lg:flex-col lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-900/10">
                <Sprout size={20} />
              </div>
              <span className="text-lg font-bold tracking-tight text-emerald-800">
                FarmChainX
              </span>
            </div>
            <p className="text-xs font-medium uppercase tracking-widest text-emerald-500">
              Agricultural Supply Chain
            </p>
          </div>

          <div className="my-10 space-y-5">
            <svg
              className="h-10 w-10 text-emerald-200"
              fill="currentColor"
              viewBox="0 0 32 32"
            >
              <path d="M10 8C6.134 8 3 11.134 3 15v9h9v-9H6c0-2.21 1.79-4 4-4V8zm16 0c-3.866 0-7 3.134-7 7v9h9v-9h-6c0-2.21 1.79-4 4-4V8z" />
            </svg>
            <h1 className="text-3xl font-bold leading-snug text-slate-800">
              Grow with the right
              <br />
              <span className="text-emerald-600">role, from day one.</span>
            </h1>
            <p className="max-w-xs text-sm leading-7 text-slate-500">
              Whether you are a farmer, distributor, retailer, or consumer, your
              account is tailored to your role in the supply chain.
            </p>
          </div>

          <div className="space-y-3">
            {REGISTER_ROLES.map((role) => {
              const active = selectedRole?.key === role.key;

              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => navigate(getRoleRegisterPath(role.key))}
                  className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-150 ${
                    active
                      ? "border-emerald-400 bg-emerald-100/80 shadow-sm"
                      : "border-emerald-100 bg-white/70 hover:border-emerald-200 hover:bg-white hover:shadow-sm"
                  }`}
                >
                  <span
                    className={`h-2 w-2 flex-shrink-0 rounded-full ${
                      active ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  />
                  <span>
                    <span
                      className={`block text-sm font-semibold ${
                        active ? "text-emerald-800" : "text-slate-700"
                      }`}
                    >
                      {role.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-400">
                      Open {role.label.toLowerCase()} registration
                    </span>
                  </span>
                  {active && (
                    <svg
                      className="ml-auto h-4 w-4 flex-shrink-0 text-emerald-500"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-8 text-xs text-slate-400">
            (c) {new Date().getFullYear()} FarmChainX - Secure role-based access
          </p>
        </section>

        <section className="px-8 py-10 sm:px-12 sm:py-14">
          <div className="mx-auto w-full max-w-lg space-y-7">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600">
                Account setup
              </p>
              <h2 className="text-2xl font-bold text-slate-900">
                {selectedRole ? `${selectedRole.label} registration` : "Choose your role"}
              </h2>
              <p className="text-sm leading-6 text-slate-600">
                {selectedRole
                  ? `Create a ${selectedRole.label.toLowerCase()} account that matches the backend role rules.`
                  : "Select a role to open its dedicated registration page."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:hidden">
              {REGISTER_ROLES.map((role) => {
                const active = selectedRole?.key === role.key;

                return (
                  <button
                    key={role.key}
                    type="button"
                    onClick={() => navigate(getRoleRegisterPath(role.key))}
                    className={`rounded-2xl border px-3 py-2.5 text-sm font-semibold transition-all duration-150 ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                        : "border-slate-300 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    }`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>

            {selectedRole ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                      Full name
                    </label>
                    <input
                      id="name"
                      name="name"
                      placeholder="Enter your full name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                      Email address
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={handleChange}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-700">
                      Mobile number
                    </label>
                    <input
                      id="phoneNumber"
                      name="phoneNumber"
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={form.phoneNumber}
                      onChange={handleChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="pincode" className="block text-sm font-medium text-slate-700">
                      Pincode
                    </label>
                    <input
                      id="pincode"
                      name="pincode"
                      placeholder="415612"
                      value={form.pincode}
                      onChange={handleChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="address" className="block text-sm font-medium text-slate-700">
                      Address
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      rows={3}
                      placeholder="House, street, village or business address"
                      value={form.address}
                      onChange={handleChange}
                      className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="city" className="block text-sm font-medium text-slate-700">
                      City
                    </label>
                    <input
                      id="city"
                      name="city"
                      placeholder="Ratnagiri"
                      value={form.city}
                      onChange={handleChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="state" className="block text-sm font-medium text-slate-700">
                      State
                    </label>
                    <input
                      id="state"
                      name="state"
                      placeholder="Maharashtra"
                      value={form.state}
                      onChange={handleChange}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                      Password
                    </label>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      placeholder="Minimum 4 characters"
                      minLength={4}
                      value={form.password}
                      onChange={handleChange}
                      required
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
                  <span className="h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" />
                  <p className="text-sm text-emerald-800">
                    Registering as <span className="font-semibold">{selectedRole.label}</span>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {isSubmitting
                    ? "Creating account..."
                    : `Create ${selectedRole.label} account`}
                </button>
              </form>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
                Select a role to continue. Admin registration is not available;
                only consumer, farmer, distributor, and retailer sign-up is supported.
              </div>
            )}

            <p className="text-center text-sm text-slate-500">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() =>
                  navigate(selectedRole ? getRoleLoginPath(selectedRole.key) : "/login")
                }
                className="font-semibold text-emerald-600 underline-offset-2 transition hover:text-emerald-700 hover:underline"
              >
                {selectedRole ? `Sign in as ${selectedRole.label}` : "Choose a login portal"}
              </button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
