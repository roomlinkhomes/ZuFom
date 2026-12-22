import { useEffect, useState } from "react";
import { sendVerificationEmail } from "../services/authService";
import { auth } from "../firebase";

const AIRBNB_RED = "#FF385C";

export default function VerifyEmail() {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  // Automatically move the user into the app once their email is verified.
  // This works even if they click the link on another tab or device,
  // as long as this page is still open and they are signed in here.
  useEffect(() => {
    let cancelled = false;

    async function checkVerified() {
      const user = auth.currentUser;
      if (!user) return;

      try {
        await user.reload();
        if (!cancelled && auth.currentUser?.emailVerified) {
          window.location.replace("/dashboard");
        }
      } catch (err) {
        console.error(err);
      }
    }

    checkVerified();
    const interval = setInterval(checkVerified, 3000);

    // Check right away when the user switches back to this tab.
    function onVisible() {
      if (document.visibilityState === "visible") checkVerified();
    }
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  async function handleResend() {
    try {
      setSending(true);
      setMessage("");
      await sendVerificationEmail();
      setMessage("Verification email sent again. Please check your inbox.");
    } catch (err) {
      console.error(err);
      setMessage("Failed to send email. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        {/* Logo */}
        <div className="mb-6">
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
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
            style={{ backgroundColor: "#FFF0F2" }}
          >
            <svg
              className="h-8 w-8"
              style={{ color: AIRBNB_RED }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>

          <h1 className="mt-6 text-2xl font-bold text-gray-900">
            Check your email
          </h1>

          <p className="mt-3 text-gray-600">
            We’ve sent a verification link to:
          </p>
          <p className="mt-1 font-medium text-gray-900">
            {auth.currentUser?.email}
          </p>

          <p className="mt-4 text-sm text-gray-500">
            Click the link in the email to verify your account. You’ll be taken
            straight into the app, with no need to log in again.
          </p>

          {message && (
            <p className="mt-4 text-sm" style={{ color: AIRBNB_RED }}>
              {message}
            </p>
          )}

          <button
            onClick={handleResend}
            disabled={sending}
            className="mt-8 w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition disabled:opacity-60"
          >
            {sending ? "Sending..." : "Resend verification email"}
          </button>

          <a
            href="/login"
            className="mt-4 inline-block text-sm font-medium hover:opacity-80"
            style={{ color: AIRBNB_RED }}
          >
            Go to Login
          </a>
        </div>
      </div>
    </main>
  );
}