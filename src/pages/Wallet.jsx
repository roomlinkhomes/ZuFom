import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { logoutUser } from "../services/authService";
import {
  ensureUserDocument,
  subscribeToWallet,
} from "../services/dashboardService";
import {
  TX_STATUS,
  payWithPaystack,
  subscribeToTransactions,
} from "../services/walletService";
import {
  subscribeToNotifications,
  markNotificationAsRead,
} from "../services/notificationService";
import SupportModal from "../components/SupportModal";
import LogoLoader from "../components/LogoLoader";

const AIRBNB_RED = "#FF385C";

const quickAmounts = [1000, 2500, 5000, 10000, 25000];

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const formatCurrency = (amount) => currency.format(Number(amount || 0));

const formatDate = (timestamp) => {
  const date = timestamp?.toDate?.();
  if (!date) return "Just now";

  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

const statusStyles = {
  [TX_STATUS.SUCCESS]: "bg-green-50 text-green-700",
  [TX_STATUS.PENDING]: "bg-amber-50 text-amber-700",
  [TX_STATUS.FAILED]: "bg-red-50 text-red-700",
};

const statusLabels = {
  [TX_STATUS.SUCCESS]: "Successful",
  [TX_STATUS.PENDING]: "Pending",
  [TX_STATUS.FAILED]: "Failed",
};

const methodLabels = {
  card: "Card",
  bank: "Bank",
  bank_transfer: "Bank transfer",
  ussd: "USSD",
  qr: "QR",
  mobile_money: "Mobile money",
};

export default function Wallet() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [amount, setAmount] = useState(2500);
  const [customAmount, setCustomAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        window.location.replace("/auth");
        return;
      }

      if (!currentUser.emailVerified) {
        window.location.replace("/verify-email");
        return;
      }

      setUser(currentUser);
      setAuthChecked(true);

      try {
        await ensureUserDocument(currentUser);
      } catch (err) {
        console.error(err);
        setDataError("We could not open your wallet. Refresh to try again.");
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const unsubscribeWallet = subscribeToWallet(user.uid, setBalance, (err) => {
      console.error(err);
      setDataError("Live balance is unavailable right now.");
    });

    const unsubscribeTx = subscribeToTransactions(
      user.uid,
      (list) => {
        setTransactions(list);
        setTxLoading(false);
      },
      (err) => {
        console.error(err);
        setTxLoading(false);
      }
    );

    const unsubscribeNotifs = subscribeToNotifications(
      user.uid,
      (list) => setNotifications(list),
      (err) => console.error(err)
    );

    return () => {
      unsubscribeWallet();
      unsubscribeTx();
      unsubscribeNotifs();
    };
  }, [user]);

  const finalAmount = customAmount ? Number(customAmount) : amount;
  const amountValid = Number.isFinite(finalAmount) && finalAmount >= 100;
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleLogout() {
    try {
      await logoutUser();
      window.location.replace("/auth");
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddFunds() {
    if (!user || !amountValid) return;

    setFormError("");
    setFormNotice("");
    setSubmitting(true);

    try {
      const result = await payWithPaystack({
        uid: user.uid,
        email: user.email,
        amount: finalAmount,
      });

      if (result?.alreadyCredited) {
        setFormNotice(
          `${formatCurrency(result.amount)} was already credited earlier.`
        );
      } else {
        setFormNotice(
          `${formatCurrency(result.amount || finalAmount)} added to your balance.`
        );
      }

      // Clear custom amount after successful payment
      setCustomAmount("");
    } catch (err) {
      if (err.message !== "CANCELLED") {
        console.error(err);
        setFormError(
          err.message || "That didn't go through. Try again in a moment."
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!authChecked) {
    return <LogoLoader />;
  }

  return (
    <main className="min-h-screen bg-[#f7f8f8] text-gray-900">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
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

            <a
              href="/"
              className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight"
              style={{ color: AIRBNB_RED }}
            >
              <img
                src="/trygrowth-icon.png"
                alt="TryGrowth Logo"
                className="h-7 w-7 object-contain"
              />
              TryGrowth
            </a>
          </div>

          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-700 transition hover:bg-gray-50 focus:outline-none"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {unreadCount > 0 && (
                <span
                  className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ backgroundColor: AIRBNB_RED }}
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-gray-200 bg-white shadow-xl py-3 z-50">
                <div className="flex items-center justify-between px-4 pb-2 border-b border-gray-100">
                  <h4 className="font-bold text-sm text-gray-900">
                    Notifications
                  </h4>
                  <span className="text-xs text-gray-500">
                    {notifications.length} total
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-gray-500">
                      No notifications yet
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={async () => {
                          if (!n.read && user) {
                            await markNotificationAsRead(user.uid, n.id);
                          }
                        }}
                        className={`p-3 text-left transition hover:bg-gray-50 cursor-pointer ${
                          !n.read ? "bg-red-50/40" : ""
                        }`}
                      >
                        <p className="text-xs font-bold text-gray-900">
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-600">
                          {n.message}
                        </p>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {formatDate(n.createdAt)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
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
                className="flex items-center gap-2 text-lg font-extrabold"
                style={{ color: AIRBNB_RED }}
              >
                <img
                  src="/trygrowth-icon.png"
                  alt="TryGrowth Logo"
                  className="h-6 w-6 object-contain"
                />
                TryGrowth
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
              <a className="block rounded-xl px-3 py-2.5 hover:bg-gray-50" href="/">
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
                className="block rounded-xl px-3 py-2.5"
                style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                href="/wallet"
              >
                Wallet
              </a>
              <a
                className="block rounded-xl px-3 py-2.5 hover:bg-gray-50"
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

      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-10">
        {dataError && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {dataError}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* BALANCE + ADD FUNDS */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl bg-gray-900 p-6 text-white shadow-sm">
              <p className="text-xs font-medium text-gray-400">
                Available balance
              </p>

              {balance === null ? (
                <div className="mt-3 h-9 w-40 animate-pulse rounded-lg bg-white/10" />
              ) : (
                <p className="mt-2 text-4xl font-extrabold tabular-nums">
                  {formatCurrency(balance)}
                </p>
              )}
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm lg:p-8">
              <h2 className="text-xl font-extrabold">Add funds</h2>
              <p className="mt-1 text-sm text-gray-500">
                Choose an amount, then pick card, bank transfer, USSD or more
                at checkout.
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {quickAmounts.map((value) => (
                  <button
                    key={value}
                    onClick={() => {
                      setAmount(value);
                      setCustomAmount("");
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                      !customAmount && amount === value
                        ? ""
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                    style={
                      !customAmount && amount === value
                        ? {
                            borderColor: AIRBNB_RED,
                            backgroundColor: "#FFF0F2",
                            color: AIRBNB_RED,
                          }
                        : undefined
                    }
                  >
                    {formatCurrency(value)}
                  </button>
                ))}
              </div>

              <label className="mt-4 block">
                <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                  Or enter a custom amount
                </span>

                <input
                  type="number"
                  min="100"
                  step="50"
                  value={customAmount}
                  onChange={(event) => setCustomAmount(event.target.value)}
                  placeholder="e.g. 1500"
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:ring-4"
                />
              </label>

              {!amountValid && (customAmount || amount) && (
                <p className="mt-4 text-xs font-semibold text-red-600">
                  Minimum top-up is {formatCurrency(100)}.
                </p>
              )}

              {formError && (
                <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </p>
              )}

              {formNotice && (
                <p
                  className="mt-4 rounded-xl border p-3 text-sm"
                  style={{
                    borderColor: "#FFD6DC",
                    backgroundColor: "#FFF0F2",
                    color: AIRBNB_RED,
                  }}
                >
                  {formNotice}
                </p>
              )}

              <button
                disabled={!amountValid || submitting}
                onClick={handleAddFunds}
                className="mt-6 w-full rounded-xl px-5 py-3.5 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-gray-300"
                style={
                  !amountValid || submitting
                    ? undefined
                    : { backgroundColor: AIRBNB_RED }
                }
              >
                {submitting
                  ? "Processing…"
                  : `Pay ${formatCurrency(finalAmount || 0)}`}
              </button>
            </div>
          </div>

          {/* TRANSACTIONS + SUPPORT */}
          <div className="space-y-6">
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-extrabold">Transactions</h2>

              {txLoading ? (
                <div className="mt-5 space-y-3">
                  {[0, 1, 2].map((key) => (
                    <div
                      key={key}
                      className="h-16 animate-pulse rounded-2xl bg-gray-100"
                    />
                  ))}
                </div>
              ) : transactions.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-gray-300 p-8 text-center">
                  <p className="font-semibold">No transactions yet</p>
                  <p className="mt-1 text-sm text-gray-500">
                    Funds you add will show up here.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">
                            {formatCurrency(tx.amount)}
                          </p>

                          <p className="mt-0.5 text-xs text-gray-500">
                            {methodLabels[tx.method] || tx.method} •{" "}
                            {formatDate(tx.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                            statusStyles[tx.status] ||
                            "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {statusLabels[tx.status] || tx.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className="rounded-3xl p-7 text-white shadow-sm"
              style={{ backgroundColor: AIRBNB_RED }}
            >
              <h2 className="text-xl font-extrabold">Payment not showing?</h2>

              <p className="mt-3 text-sm leading-6 text-white/90">
                If your balance hasn't updated after a transfer or card
                payment, message support with your reference.
              </p>

              <button
                type="button"
                onClick={() => setShowSupport(true)}
                className="mt-6 inline-block rounded-xl bg-white px-5 py-3 text-sm font-bold transition hover:bg-gray-50"
                style={{ color: AIRBNB_RED }}
              >
                Contact support
              </button>
            </div>
          </div>
        </div>
      </div>

      <SupportModal open={showSupport} onClose={() => setShowSupport(false)} />
    </main>
  );
}