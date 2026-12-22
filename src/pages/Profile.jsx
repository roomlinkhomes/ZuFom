import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import { doc, getDoc, updateDoc, serverTimestamp, deleteField } from "firebase/firestore";
import { HiOutlineBell } from "react-icons/hi";
import { auth, db } from "../firebase";
import { logoutUser } from "../services/authService";
import {
  markNotificationsRead,
  subscribeToNotifications,
} from "../services/dashboardService";
import SupportModal from "../components/SupportModal";
import LogoLoader from "../components/LogoLoader";
import {
  isValidEmailFormat,
  isBusinessEmail,
  normalizeEmail,
} from "../utils/emailValidation";

const AIRBNB_RED = "#FF385C";
const functions = getFunctions(auth.app, "us-central1");
const sendEmailChangeCodeCallable = httpsCallable(
  functions,
  "sendEmailChangeCode"
);
const verifyEmailChangeCallable = httpsCallable(functions, "verifyEmailChange");

const formatTimeAgo = (timestamp) => {
  const date = timestamp?.toDate?.();
  if (!date) return "Just now";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function Profile() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Drawer, notifications, support
  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Edit states
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Email change (Zoho SMTP 6-digit OTP flow)
  const [showEmail, setShowEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [codeSentTo, setCodeSentTo] = useState("");
  const [otpCode, setOtpCode] = useState("");

  // Password
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Delete
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  const fromReviews =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("from") === "reviews";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        window.location.replace("/auth");
        return;
      }

      try {
        await currentUser.reload();
      } catch (err) {
        console.error(err);
      }

      if (!currentUser.emailVerified) {
        window.location.replace("/verify-email");
        return;
      }

      setUser(currentUser);
      setAuthChecked(true);

      try {
        const snap = await getDoc(doc(db, "users", currentUser.uid));
        if (snap.exists()) {
          const data = snap.data();
          setProfile(data);
          setDisplayName(data.displayName || currentUser.displayName || "");
          if (data.pendingEmail) {
            setCodeSentTo(data.pendingEmail);
          }
        } else {
          setDisplayName(currentUser.displayName || "");
        }
      } catch (err) {
        console.error(err);
        setError("Could not load profile.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const unsubscribe = subscribeToNotifications(
      user.uid,
      setNotifications,
      (err) => console.error(err)
    );

    return () => unsubscribe();
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasBusinessEmail = user ? isBusinessEmail(user.email || "") : false;

  async function markAllAsRead() {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (!user || unreadIds.length === 0) return;

    try {
      await markNotificationsRead(user.uid, unreadIds);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSaveProfile() {
    if (!user) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await updateProfile(user, { displayName: displayName.trim() });

      await updateDoc(doc(db, "users", user.uid), {
        displayName: displayName.trim(),
        updatedAt: serverTimestamp(),
      });

      setProfile((prev) => ({ ...prev, displayName: displayName.trim() }));
      setEditing(false);
      setMessage("Profile updated successfully.");
    } catch (err) {
      console.error(err);
      setError("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleChangeEmail() {
    if (!user) return;
    setError("");
    setMessage("");

    const normalized = normalizeEmail(newEmail);

    if (!isValidEmailFormat(normalized)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (normalized === normalizeEmail(user.email || "")) {
      setError("That is already your current email.");
      return;
    }

    if (!emailPassword) {
      setError("Enter your current password to confirm the change.");
      return;
    }

    const providers = user.providerData?.map((p) => p.providerId) || [];
    if (!providers.includes("password")) {
      setError(
        "This account uses Google sign-in. Re-authenticate with Google or contact support to change email."
      );
      return;
    }

    setSaving(true);
    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        emailPassword
      );
      await reauthenticateWithCredential(user, credential);

      const res = await sendEmailChangeCodeCallable({ newEmail: normalized });
      const pending = normalizeEmail(res?.data?.pendingEmail || normalized);

      setCodeSentTo(pending);
      setOtpCode("");
      setEmailPassword("");
      setProfile((prev) => ({ ...(prev || {}), pendingEmail: pending }));
      setMessage(
        `6-digit verification code sent to ${pending} via Zoho Mail. Check Inbox and Spam/Junk, then enter the code below.`
      );
    } catch (err) {
      console.error("handleChangeEmail error:", err);
      if (
        err.code === "auth/wrong-password" ||
        err.code === "auth/invalid-credential"
      ) {
        setError("Current password is incorrect.");
      } else if (err.code === "auth/requires-recent-login") {
        setError(
          "For security, please log out and log back in, then try again."
        );
      } else if (err.code === "functions/invalid-argument") {
        setError(err.message || "Enter a valid email address.");
      } else if (err.code === "functions/unauthenticated") {
        setError("Your session expired. Please sign in again.");
      } else {
        setError(
          err?.message
            ? `Failed to send verification code: ${err.message}`
            : "Failed to send verification code. Try again or contact support."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleUseAnotherEmail() {
    if (!user || saving) return;

    setError("");
    setMessage("");
    setOtpCode("");
    setCodeSentTo("");
    setNewEmail("");
    setEmailPassword("");

    // Clear the stale pending-email marker so the form returns to email entry.
    // The next sendEmailChangeCode request will create a fresh verification flow.
    try {
      await updateDoc(doc(db, "users", user.uid), {
        pendingEmail: deleteField(),
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        delete next.pendingEmail;
        return next;
      });
    } catch (err) {
      console.error("Could not clear pending email:", err);
      // Keep the UI usable even if the profile marker could not be cleared.
      setProfile((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        delete next.pendingEmail;
        return next;
      });
    }
  }

  async function handleVerifyEmailCode() {
    if (!user) return;
    setError("");
    setMessage("");

    const cleanCode = otpCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setError("Enter the 6-digit verification code.");
      return;
    }

    setSaving(true);
    try {
      const res = await verifyEmailChangeCallable({ code: cleanCode });
      const updatedEmail = normalizeEmail(
        res?.data?.email || codeSentTo || profile?.pendingEmail
      );

      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setUser(auth.currentUser);
      setProfile((prev) => ({
        ...(prev || {}),
        email: updatedEmail || auth.currentUser.email,
        pendingEmail: null,
      }));
      setNewEmail("");
      setOtpCode("");
      setCodeSentTo("");
      setShowEmail(false);
      setMessage("Email address updated and verified.");
    } catch (err) {
      console.error("handleVerifyEmailCode error:", err);
      if (err.code === "functions/permission-denied") {
        setError("Invalid verification code.");
      } else if (err.code === "functions/deadline-exceeded") {
        setError("Verification code expired. Request a new code.");
      } else if (err.code === "functions/resource-exhausted") {
        setError("Too many attempts. Request a new code.");
      } else if (err.code === "functions/failed-precondition") {
        setError("No pending email change found. Start again.");
      } else if (err.code === "functions/already-exists") {
        setError("That email is already used by another account.");
      } else {
        setError(
          err?.message
            ? `Verification failed: ${err.message}`
            : "Could not verify code. Try again."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (!user) return;
    setError("");
    setMessage("");

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword
      );
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setMessage("Password changed successfully.");
    } catch (err) {
      console.error(err);
      if (
        err.code === "auth/wrong-password" ||
        err.code === "auth/invalid-credential"
      ) {
        setError("Current password is incorrect.");
      } else {
        setError("Failed to change password.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    if (!user) return;
    setError("");
    setSaving(true);

    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        deletePassword
      );
      await reauthenticateWithCredential(user, credential);
      await deleteUser(user);
      window.location.replace("/auth");
    } catch (err) {
      console.error(err);
      if (
        err.code === "auth/wrong-password" ||
        err.code === "auth/invalid-credential"
      ) {
        setError("Password is incorrect.");
      } else {
        setError("Failed to delete account. Contact support.");
      }
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logoutUser();
    window.location.replace("/auth");
  }

  const joinDate = profile?.createdAt?.toDate?.()
    ? profile.createdAt.toDate().toLocaleDateString("en-NG", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  if (!authChecked || loading) {
    return <LogoLoader />;
  }

  const activePendingEmail = codeSentTo;

  return (
    <main className="min-h-screen bg-[#f7f8f8] text-gray-900">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="flex h-10 w-10 flex-col items-center justify-center gap-[5px] rounded-xl border border-gray-200 transition hover:bg-gray-50 focus:outline-none focus-visible:ring-2"
            >
              <span className="block h-0.5 w-4 rounded bg-gray-800" />
              <span className="block h-0.5 w-4 rounded bg-gray-800" />
              <span className="block h-0.5 w-4 rounded bg-gray-800" />
            </button>

            <a href="/" className="flex items-center gap-2">
              <img
                src="/trygrowth-icon.png"
                alt="ZuFom"
                className="h-8 w-auto object-contain"
              />
              <span
                className="text-xl font-extrabold tracking-tight"
                style={{ color: AIRBNB_RED }}
              >
                ZuFom
              </span>
            </a>
          </div>

          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-700 transition hover:bg-gray-50 focus:outline-none focus-visible:ring-2"
            >
              <HiOutlineBell className="h-5 w-5" />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotificationsOpen(false)}
                />

                <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                    <h3 className="font-bold text-gray-900">Notifications</h3>

                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs font-semibold text-red-500 hover:underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-gray-500">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div
                          key={notif.id}
                          className={`border-b border-gray-50 px-4 py-3 transition hover:bg-gray-50 ${
                            !notif.read ? "bg-red-50/40" : ""
                          }`}
                        >
                          <p className="text-sm font-semibold text-gray-900">
                            {notif.title}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-600">
                            {notif.message}
                          </p>
                          <p className="mt-1 text-[11px] text-gray-400">
                            {formatTimeAgo(notif.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* LOGOUT CONFIRMATION */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900">Log out?</h3>
            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to log out of your account?
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                style={{ backgroundColor: AIRBNB_RED }}
              >
                Yes, log out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDE MENU */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            className="flex h-full w-72 max-w-[80%] flex-col bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-lg font-extrabold"
                style={{ color: AIRBNB_RED }}
              >
                ZuFom
              </span>

              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-xl p-2 text-xl leading-none text-gray-400 hover:bg-gray-100"
              >
                ×
              </button>
            </div>

            <nav className="mt-8 space-y-1 text-sm font-semibold text-gray-700">
              <a
                className="block rounded-xl px-3 py-2.5 hover:bg-gray-50"
                href="/"
              >
                Home
              </a>
              <a
                className="block rounded-xl px-3 py-2.5 hover:bg-gray-50"
                href="/dashboard"
              >
                Dashboard
              </a>
              <a
                className="block rounded-xl px-3 py-2.5 hover:bg-gray-50"
                href="/orders"
              >
                Orders
              </a>
              <a
                className="block rounded-xl px-3 py-2.5 hover:bg-gray-50"
                href="/wallet"
              >
                Wallet
              </a>
              <a
                className="block rounded-xl px-3 py-2.5"
                style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                href="/profile"
              >
                Profile
              </a>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setShowSupport(true);
                }}
                className="block w-full rounded-xl px-3 py-2.5 text-left hover:bg-gray-50"
              >
                Support
              </button>
            </nav>

            <button
              onClick={() => {
                setMenuOpen(false);
                setShowLogoutConfirm(true);
              }}
              className="mt-auto w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Log out
            </button>
          </aside>
        </div>
      )}

      <div className="mx-auto max-w-3xl px-5 py-8">
        <h1 className="text-2xl font-extrabold">Profile</h1>
        <p className="mt-1 text-sm text-gray-500">Manage your account details</p>

        {message && (
          <div className="mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {fromReviews && !hasBusinessEmail && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">Business email needed for Reviews</p>
            <p className="mt-1 leading-6">
              Reviews & Ratings is limited to company accounts. Update your
              email below to a work domain (e.g. you@yourcompany.com), then
              return to Reviews to continue.
            </p>
          </div>
        )}

        {/* Profile Card */}
        <div className="mt-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500">Display name</p>
              {editing ? (
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full max-w-xs rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2"
                />
              ) : (
                <p className="mt-1 text-lg font-bold">
                  {displayName || "Not set"}
                </p>
              )}
            </div>

            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
              >
                Edit profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditing(false);
                    setDisplayName(
                      profile?.displayName || user.displayName || ""
                    );
                  }}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: AIRBNB_RED }}
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-gray-500">Email</p>
              <p className="mt-1 font-semibold break-all">{user.email}</p>
              {profile?.pendingEmail && (
                <p className="mt-1 text-xs text-amber-700">
                  Pending verification: {profile.pendingEmail}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">Member since</p>
              <p className="mt-1 font-semibold">{joinDate}</p>
            </div>
          </div>
        </div>

        {/* Change Email */}
        <div className="mt-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Email address</h2>
              <p className="mt-0.5 text-sm text-gray-500">
                Update your login email. We&apos;ll send a 6-digit code via
                Zoho Mail to confirm the new address.
              </p>
            </div>
            <button
              onClick={() => {
                const nextOpen = !showEmail;
                setShowEmail(nextOpen);
                setError("");
                setMessage("");
                if (!nextOpen) {
                  setNewEmail("");
                  setEmailPassword("");
                  setOtpCode("");
                  setCodeSentTo("");
                }
              }}
              className="shrink-0 text-sm font-semibold"
              style={{ color: AIRBNB_RED }}
            >
              {showEmail ? "Cancel" : "Change email"}
            </button>
          </div>

          {showEmail && (
            <div className="mt-5 space-y-4">
              {!activePendingEmail ? (
                <>
                  <input
                    type="email"
                    placeholder="New email address"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none"
                  />
                  <input
                    type="password"
                    placeholder="Current password (to confirm)"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none"
                  />
                  <button
                    onClick={handleChangeEmail}
                    disabled={saving || !newEmail.trim() || !emailPassword}
                    className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-60"
                    style={{ backgroundColor: AIRBNB_RED }}
                  >
                    {saving ? "Sending code…" : "Send verification code"}
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm text-gray-600">
                    Enter the 6-digit code sent to{" "}
                    <span className="font-semibold text-gray-900">
                      {activePendingEmail}
                    </span>
                    .
                  </p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit verification code"
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm tracking-widest outline-none"
                  />
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleUseAnotherEmail}
                      disabled={saving}
                      className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                    >
                      Use another email
                    </button>
                    <button
                      type="button"
                      onClick={handleVerifyEmailCode}
                      disabled={saving || otpCode.trim().length !== 6}
                      className="flex-1 rounded-xl py-3 text-sm font-bold text-white disabled:opacity-60"
                      style={{ backgroundColor: AIRBNB_RED }}
                    >
                      {saving ? "Verifying…" : "Verify & update email"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Change Password */}
        <div className="mt-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Password</h2>
            <button
              onClick={() => setShowPassword(!showPassword)}
              className="text-sm font-semibold"
              style={{ color: AIRBNB_RED }}
            >
              {showPassword ? "Cancel" : "Change password"}
            </button>
          </div>

          {showPassword && (
            <div className="mt-5 space-y-4">
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none"
              />
              <input
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none"
              />
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none"
              />
              <button
                onClick={handleChangePassword}
                disabled={saving}
                className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-60"
                style={{ backgroundColor: AIRBNB_RED }}
              >
                {saving ? "Updating…" : "Update password"}
              </button>
            </div>
          )}
        </div>

        {/* Delete Account */}
        <div className="mt-6 rounded-3xl border border-red-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-red-600">Danger zone</h2>
          <p className="mt-1 text-sm text-gray-500">
            Permanently delete your account and all data. This cannot be
            undone.
          </p>

          {!showDelete ? (
            <button
              onClick={() => setShowDelete(true)}
              className="mt-4 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Delete account
            </button>
          ) : (
            <div className="mt-4 space-y-3">
              <input
                type="password"
                placeholder="Enter your password to confirm"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDelete(false);
                    setDeletePassword("");
                  }}
                  className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={saving || !deletePassword}
                  className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Deleting…" : "Yes, delete my account"}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-8 text-center text-sm text-gray-500">
          Need help?{" "}
          <button
            type="button"
            onClick={() => setShowSupport(true)}
            className="font-semibold hover:underline"
            style={{ color: AIRBNB_RED }}
          >
            Contact support
          </button>
        </p>
      </div>

      <SupportModal open={showSupport} onClose={() => setShowSupport(false)} />
    </main>
  );
}