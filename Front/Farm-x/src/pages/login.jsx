import { useMemo, useState } from "react";
import { Sprout } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  extractUserRole,
  extractUserRoles,
  getDashboardPath,
  getRoleConfig,
  getRoleLoginPath,
  getRoleRegisterPath,
  LOGIN_ROLES,
  persistUserSession,
} from "../utils/auth";

const initialFormState = {
  email: "",
  password: "",
};

export default function Login() {
  const navigate = useNavigate();
  const { role: roleSlug } = useParams();
  const [form, setForm] = useState(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedRole = useMemo(() => getRoleConfig(roleSlug), [roleSlug]);
  const isValid = form.email.trim() && form.password.trim();

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!isValid || isSubmitting || !selectedRole) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("http://localhost:8080/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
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

      const availableRoles = extractUserRoles(data);

      if (!availableRoles.includes(selectedRole.key)) {
        throw {
          message: `This account does not have ${selectedRole.label} access.`,
        };
      }

      persistUserSession(data, selectedRole.key);

      const destination = getDashboardPath(selectedRole.key || extractUserRole(data));

      alert("Login successful");
      navigate(destination, { replace: true });
    } catch (error) {
      console.error("LOGIN ERROR:", error);
      alert(error?.message || "Invalid email or password");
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

      <div className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-emerald-100 bg-white/95 shadow-xl shadow-emerald-100/50 backdrop-blur-sm xl:grid xl:grid-cols-[1fr_1.1fr]">
        <section className="hidden border-r border-emerald-100 bg-gradient-to-b from-white via-emerald-50 to-sky-100 px-12 py-14 xl:flex xl:flex-col xl:justify-between">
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
              From soil to shelf,
              <br />
              <span className="text-emerald-600">every step is trusted.</span>
            </h1>
            <p className="max-w-xs text-sm leading-7 text-slate-500">
              FarmChainX connects farmers, distributors, and retailers on a single
              transparent platform, ensuring fresh produce reaches the right hands
              at the right time.
            </p>
          </div>

          <div className="space-y-3">
            {[
              "Real-time crop & harvest tracking",
              "End-to-end supply chain visibility",
              "Role-based analytics dashboards",
            ].map((text) => (
              <div
                key={text}
                className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white/70 px-4 py-3 shadow-sm"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="text-sm font-medium text-slate-600">{text}</span>
              </div>
            ))}
          </div>

          <p className="mt-8 text-xs text-slate-400">
            (c) {new Date().getFullYear()} FarmChainX - Secure role-based access
          </p>
        </section>

        <section className="px-8 py-10 sm:px-12 sm:py-14">
          <div className="mx-auto w-full max-w-md space-y-8">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600">
                Role-based access
              </p>
              <h2 className="text-2xl font-bold text-slate-900">
                {selectedRole ? `${selectedRole.label} login` : "Choose your portal"}
              </h2>
              <p className="text-sm leading-6 text-slate-600">
                {selectedRole
                  ? `Sign in with an account that has ${selectedRole.label.toLowerCase()} access.`
                  : "Select a role portal below to get started."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {LOGIN_ROLES.map((role) => {
                const active = selectedRole?.key === role.key;

                return (
                  <button
                    key={role.key}
                    type="button"
                    onClick={() => navigate(getRoleLoginPath(role.key))}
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
                <div className="space-y-1.5">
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
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      className="text-xs font-medium text-emerald-600 transition hover:text-emerald-700"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!isValid || isSubmitting}
                  className="mt-2 w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  {isSubmitting ? "Signing in..." : `Sign in as ${selectedRole.label}`}
                </button>
              </form>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
                Select a role portal above to open its dedicated login page.
              </div>
            )}

            <p className="text-center text-sm text-slate-500">
              {selectedRole?.registerAllowed
                ? "Need a new account? "
                : "Looking for a user account? "}
              <button
                type="button"
                onClick={() =>
                  navigate(
                    selectedRole?.registerAllowed
                      ? getRoleRegisterPath(selectedRole.key)
                      : "/register",
                  )
                }
                className="font-semibold text-emerald-600 underline-offset-2 transition hover:text-emerald-700 hover:underline"
              >
                {selectedRole?.registerAllowed
                  ? `Create a ${selectedRole.label.toLowerCase()} account`
                  : "Choose a registration role"}
              </button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
