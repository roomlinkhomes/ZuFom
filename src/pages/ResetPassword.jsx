import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase";
import LogoLoader from "../components/LogoLoader";

const AIRBNB_RED = "#FF385C";

export default function ResetPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, email.trim(), {
        url: `${window.location.origin}/login`,
        handleCodeInApp: false,
      });
      setSent(true);
    } catch (err) {
      console.error(err);

      switch (err.code) {
        case "auth/invalid-email":
          setError("Please enter a valid email address.");
          break;
        case "auth/user-not-found":
          // Don't reveal whether the email exists
          setSent(true);
          break;
        case "auth/too-many-requests":
          setError("Too many attempts. Please try again later.");
          break;
        default:
          setError("Unable to send reset email. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <LogoLoader />;
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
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
          <p className="mt-2 text-gray-600">Reset your password</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          {sent ? (
            <>
              <h1 className="text-2xl font-bold text-gray-900 text-center">
                Check your email
              </h1>
              <p className="mt-3 text-center text-sm text-gray-600 leading-6">
                If an account exists for{" "}
                <span className="font-semibold text-gray-900">{email}</span>,
                we’ve sent a link to reset your password.
              </p>
              <p className="mt-2 text-center text-sm text-gray-500">
                The link expires in about an hour. Check spam if you don’t see
                it.
              </p>

              <a
                href="/login"
                className="mt-8 block w-full rounded-xl px-4 py-3.5 text-center text-sm font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: AIRBNB_RED }}
              >
                Back to log in
              </a>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-gray-900 text-center">
                Forgot password?
              </h1>
              <p className="mt-2 text-center text-gray-600 text-sm">
                Enter your email and we’ll send you a reset link
              </p>

              {error && (
                <div className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:ring-2"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl px-4 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{ backgroundColor: AIRBNB_RED }}
                >
                  Send reset link
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-8 text-center text-sm text-gray-500">
          <a
            href="/login"
            className="font-medium hover:opacity-80"
            style={{ color: AIRBNB_RED }}
          >
            ← Back to log in
          </a>
        </p>
      </div>
    </main>
  );
}