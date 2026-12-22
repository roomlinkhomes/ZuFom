import { useState } from "react";
import { signInWithGoogle } from "../services/authService";

const AIRBNB_RED = "#FF385C";

export default function Auth() {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleSignIn() {
    setError("");

    try {
      setGoogleLoading(true);
      const user = await signInWithGoogle();

      if (!user.emailVerified) {
        window.location.href = "/verify-email";
        return;
      }

      window.location.href = "/dashboard";
    } catch (err) {
      console.error(err);

      switch (err.code) {
        case "auth/popup-closed-by-user":
          setError("Google sign-in was cancelled.");
          break;
        case "auth/popup-blocked":
          setError("Your browser blocked the Google sign-in window.");
          break;
        case "auth/account-exists-with-different-credential":
          setError(
            "An account already exists with this email using another sign-in method."
          );
          break;
        default:
          setError("Unable to sign in with Google. Please try again.");
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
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
          <p className="mt-2 text-gray-600">Grow your social presence</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h1 className="text-2xl font-bold text-gray-900 text-center">
            Welcome
          </h1>
          <p className="mt-2 text-center text-gray-600 text-sm">
            Log in or create an account to get started
          </p>

          {error && (
            <div className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Google Button */}
          <button
            type="button"
            disabled={googleLoading}
            className="mt-8 w-full flex items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-60 disabled:cursor-not-allowed"
            onClick={handleGoogleSignIn}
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
            {googleLoading ? "Signing in..." : "Continue with Google"}
          </button>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-4 text-gray-500">or</span>
            </div>
          </div>

          {/* Email / Password options */}
          <div className="space-y-3">
            <a
              href="/login"
              className="block w-full rounded-xl px-4 py-3.5 text-center text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: AIRBNB_RED }}
            >
              Log in
            </a>

            <a
              href="/register"
              className="block w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-center text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Create account
            </a>
          </div>
        </div>

        {/* Back link */}
        <p className="mt-8 text-center text-sm text-gray-500">
          <a
            href="/"
            className="font-medium hover:opacity-80"
            style={{ color: AIRBNB_RED }}
          >
            ← Back to home
          </a>
        </p>
      </div>
    </main>
  );
}