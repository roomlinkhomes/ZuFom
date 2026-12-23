import { useState } from "react";
import {
  registerUser,
  signInWithGoogle,
  sendVerificationEmail,
} from "../services/authService";

import { validateWorkEmail } from "../utils/emailValidation";

const AIRBNB_RED = "#FF385C";

function trackRegistration(method = "email") {
  const GA_ID = import.meta.env.VITE_GA4_MEASUREMENT_ID;
  const CONSENT_KEY = "zufom_cookie_consent_v1";

  if (!GA_ID || typeof window.gtag !== "function") return;

  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    if (!saved) return;

    const consent = JSON.parse(saved);

    if (
      consent.version !== 1 ||
      consent.preferences?.analytics !== true
    ) {
      return;
    }

    window.gtag("event", "sign_up", {
      method,
    });
  } catch (error) {
    console.error("Registration analytics error:", error);
  }
}

export default function Register() {
  const [form, setForm] = useState({
    accountType: "individual",
    fullName: "",
    companyName: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleAccountTypeChange(type) {
    setError("");
    setForm((current) => ({
      ...current,
      accountType: type,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const email = form.email.trim().toLowerCase();

    if (!form.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (form.accountType === "business" && !form.companyName.trim()) {
      setError("Please enter your company name.");
      return;
    }

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    if (form.accountType === "business") {
      const check = validateWorkEmail(email);
      if (!check.valid) {
        setError(check.reason);
        return;
      }
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      await registerUser({
        fullName: form.fullName.trim(),
        companyName:
          form.accountType === "business" ? form.companyName.trim() : "",
        accountType: form.accountType,
        workEmail: form.accountType === "business" ? email : "",
        email,
        password: form.password,
      });

      trackRegistration("email");

      await sendVerificationEmail();
      window.location.href = "/verify-email";
    } catch (err) {
      console.error(err);

      switch (err.code) {
        case "auth/email-already-in-use":
          setError("An account with this email already exists.");
          break;
        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;
        case "auth/weak-password":
          setError("Your password is too weak.");
          break;
        default:
          setError("Unable to create your account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    setGoogleLoading(true);

    try {
      await signInWithGoogle();

      trackRegistration("google");

      window.location.href = "/dashboard";
    } catch (err) {
      console.error(err);

      if (err.code === "auth/popup-closed-by-user") {
        setError("Google sign-in was cancelled.");
      } else if (err.code === "auth/popup-blocked") {
        setError("Your browser blocked the Google sign-in window.");
      } else {
        setError("Unable to continue with Google. Please try again.");
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <a
            href="/"
            className="inline-flex items-center gap-2.5 text-3xl font-bold tracking-tight"
            style={{ color: AIRBNB_RED }}
          >
            <img
              src="/trygrowth-icon.png"
              alt="TryGrowth Logo"
              className="h-9 w-9 object-contain"
            />
            TryGrowth
          </a>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h1 className="text-2xl font-bold text-gray-900 text-center">
            Create your account
          </h1>

          <p className="mt-2 text-center text-gray-600 text-sm">
            Join TryGrowth and start promoting your content
          </p>

          {error && (
            <div className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || loading}
            className="mt-8 w-full flex items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>

            {googleLoading ? "Connecting..." : "Continue with Google"}
          </button>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>

            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-4 text-gray-500">or</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Account type
              </label>

              <div className="grid grid-cols-2 gap-3">
                {["individual", "business"].map((type) => {
                  const active = form.accountType === type;

                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleAccountTypeChange(type)}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "border-transparent text-white"
                          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                      }`}
                      style={
                        active ? { backgroundColor: AIRBNB_RED } : undefined
                      }
                    >
                      {type === "individual" ? "Individual" : "Business"}
                    </button>
                  );
                })}
              </div>

              {form.accountType === "business" && (
                <p className="mt-1.5 text-xs text-gray-500">
                  Use your company domain email (no Gmail, Yahoo, Outlook, etc.).
                </p>
              )}
            </div>

            {form.accountType === "business" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Company name
                </label>

                <input
                  name="companyName"
                  type="text"
                  value={form.companyName}
                  onChange={handleChange}
                  placeholder="Acme Ltd"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:ring-2"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Full name
              </label>

              <input
                name="fullName"
                type="text"
                value={form.fullName}
                onChange={handleChange}
                placeholder="Your full name"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:ring-2"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {form.accountType === "business"
                  ? "Work email address"
                  : "Email address"}
              </label>

              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder={
                  form.accountType === "business"
                    ? "you@company.com"
                    : "you@example.com"
                }
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:ring-2"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Password
              </label>

              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 pr-12 text-sm outline-none focus:ring-2"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-gray-800 focus:outline-none"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full rounded-xl px-4 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ backgroundColor: AIRBNB_RED }}
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-6 text-gray-500">
            By creating an account, you agree to our{" "}
            <a
              href="/terms-of-use.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold hover:underline"
              style={{ color: AIRBNB_RED }}
            >
              Terms of Use
            </a>{" "}
            and acknowledge our{" "}
            <a
              href="/privacy-policy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold hover:underline"
              style={{ color: AIRBNB_RED }}
            >
              Privacy Policy
            </a>.
          </p>

          <p className="mt-8 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <a
              href="/login"
              className="font-semibold hover:opacity-80"
              style={{ color: AIRBNB_RED }}
            >
              Log in
            </a>
          </p>
        </div>

        <p className="mt-8 text-center text-sm text-gray-500">
          <a
            href="/auth"
            className="font-medium hover:opacity-80"
            style={{ color: AIRBNB_RED }}
          >
            ← Back to options
          </a>
        </p>
      </div>
    </main>
  );
}