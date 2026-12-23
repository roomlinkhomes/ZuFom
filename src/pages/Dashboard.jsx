import { useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  SiInstagram,
  SiFacebook,
  SiX,
  SiYoutube,
  SiTiktok,
  SiThreads,
  SiQuora,
} from "react-icons/si";
import { FaLinkedinIn } from "react-icons/fa6";
import {
  FaGlobe,
  FaMobileAlt,
  FaPoll,
  FaStar,
  FaVideo,
} from "react-icons/fa";
import { HiOutlineBell } from "react-icons/hi";
import { auth } from "../firebase";
import { logoutUser } from "../services/authService";
import SupportModal from "../components/SupportModal";
import {
  ORDER_STATUS,
  ensureUserDocument,
  isActiveStatus,
  markNotificationsRead,
  subscribeToNotifications,
  subscribeToOrders,
  subscribeToWallet,
  summariseOrders,
} from "../services/dashboardService";

const AIRBNB_RED = "#FF385C";

const platforms = [
  {
    id: "instagram",
    name: "Instagram",
    Icon: SiInstagram,
    color: "#E1306C",
  },
  {
    id: "facebook",
    name: "Facebook",
    Icon: SiFacebook,
    color: "#1877F2",
  },
  {
    id: "x",
    name: "X",
    Icon: SiX,
    color: "#000000",
  },
  {
    id: "youtube",
    name: "YouTube",
    Icon: SiYoutube,
    color: "#FF0000",
  },
  {
    id: "tiktok",
    name: "TikTok",
    Icon: SiTiktok,
    color: "#010101",
  },
  {
    id: "threads",
    name: "Threads",
    Icon: SiThreads,
    color: "#000000",
  },
  {
    id: "quora",
    name: "Quora",
    Icon: SiQuora,
    color: "#B92B27",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    Icon: FaLinkedinIn,
    color: "#0A66C2",
  },
];

const platformsById = Object.fromEntries(platforms.map((p) => [p.id, p]));

// Services shown on the dashboard
const dashboardServices = [
  {
    id: "reviews",
    label: "Reviews & Ratings",
    name: "Reviews & Ratings",
    description: "Get authentic reviews and ratings for your product or service.",
    Icon: FaStar,
    href: "/reviews",
  },
  {
    id: "app-testing",
    label: "App Testing",
    name: "App Testing",
    description: "Real testers for your Android or iOS app.",
    Icon: FaMobileAlt,
    href: "/app-testing",
  },
  {
    id: "website-testing",
    label: "Website Testing",
    name: "Website Testing",
    description: "Functionality, usability and bug reports for your site.",
    Icon: FaGlobe,
    href: "/website-testing",
  },
  {
    id: "surveys",
    label: "Surveys",
    name: "Surveys & Research",
    description: "Collect structured feedback from real people.",
    Icon: FaPoll,
    href: "/surveys",
  },
  {
    id: "ugc",
    label: "UGC",
    name: "UGC & Content Creation",
    description: "Authentic user-generated content and creative assets.",
    Icon: FaVideo,
    href: "/ugc",
  },
];

const statusLabels = {
  [ORDER_STATUS.PENDING]: "Queued",
  [ORDER_STATUS.PROCESSING]: "Processing",
  [ORDER_STATUS.RUNNING]: "Running",
  [ORDER_STATUS.COMPLETED]: "Completed",
  [ORDER_STATUS.CANCELLED]: "Cancelled",
};

const statusStyles = {
  [ORDER_STATUS.PENDING]: "bg-gray-100 text-gray-700",
  [ORDER_STATUS.PROCESSING]: "bg-amber-50 text-amber-700",
  [ORDER_STATUS.RUNNING]: "bg-red-50 text-red-700",
  [ORDER_STATUS.COMPLETED]: "bg-blue-50 text-blue-700",
  [ORDER_STATUS.CANCELLED]: "bg-red-50 text-red-700",
};

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const formatCurrency = (amount) => currency.format(Number(amount || 0));

const formatCompact = (value) =>
  new Intl.NumberFormat("en-NG", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value || 0));

const formatDate = (timestamp) => {
  const date = timestamp?.toDate?.();
  if (!date) return "Just now";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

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

  return formatDate(timestamp);
};

function orderProgress(order) {
  if (order.status === ORDER_STATUS.COMPLETED) return 100;
  if (order.status === ORDER_STATUS.CANCELLED) return 0;

  if (order.unit?.includes("1,000") && order.quantity) {
    const ratio = (Number(order.delivered || 0) / Number(order.quantity)) * 100;
    return Math.min(Math.round(ratio), 99);
  }

  return order.status === ORDER_STATUS.RUNNING ? 50 : 10;
}

function StatCell({ label, value, empty }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>

      <p
        className={`mt-1 text-xl font-extrabold tabular-nums ${
          empty ? "text-gray-300" : "text-gray-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [balance, setBalance] = useState(null);
  const [balanceHidden, setBalanceHidden] = useState(false);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  // Notifications
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);
  const seenNotifIds = useRef(new Set());
  const notifsReady = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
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

  const unsubscribeWallet = subscribeToWallet(
    user.uid,
    setBalance,
    (err) => {
      console.error(err);
      setDataError("Live balance is unavailable right now.");
    }
  );

  const unsubscribeOrders = subscribeToOrders(
    user.uid,
    (list) => {
      setOrders(list);
      setOrdersLoading(false);
    },
    (err) => {
      console.error(err);
      setOrdersLoading(false);
    },
    (order) => {
      try {
        const saved = localStorage.getItem("zufom_cookie_consent_v1");

        if (!saved) return;

        const consent = JSON.parse(saved);

        if (
          consent.version !== 1 ||
          consent.preferences?.analytics !== true
        ) {
          return;
        }

        if (typeof window.gtag !== "function") return;

        window.gtag("event", "order_completed", {
          transaction_id: order.id,
          value: Number(order.amount || 0),
          currency: "NGN",
          service_name: order.serviceName || "Unknown service",
          platform_name: order.platformName || "Unknown platform",
        });
      } catch (error) {
        console.error("Order analytics error:", error);
      }
    }
  );

  const unsubscribeNotifications = subscribeToNotifications(
    user.uid,
    (list) => {
      if (notifsReady.current) {
        const fresh = list.find(
          (n) => !n.read && !seenNotifIds.current.has(n.id)
        );

        if (fresh) setToast(fresh);
      }

      list.forEach((n) => seenNotifIds.current.add(n.id));
      notifsReady.current = true;
      setNotifications(list);
    },
    (err) => console.error(err)
  );

  return () => {
    unsubscribeWallet();
    unsubscribeOrders();
    unsubscribeNotifications();
  };
}, [user]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const stats = useMemo(() => summariseOrders(orders), [orders]);
  const hasOrders = orders.length > 0;
  const recentOrders = orders.slice(0, 5);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const firstName = user?.displayName?.trim().split(/\s+/)[0] || "";

  async function handleLogout() {
    try {
      await logoutUser();
      window.location.replace("/auth");
    } catch (err) {
      console.error(err);
    }
  }

  async function markAllAsRead() {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (!user || unreadIds.length === 0) return;

    try {
      await markNotificationsRead(user.uid, unreadIds);
    } catch (err) {
      console.error(err);
    }
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div
            className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200"
            style={{ borderTopColor: AIRBNB_RED }}
          />
          <p className="mt-3 text-sm text-gray-500">Opening your dashboard…</p>
        </div>
      </div>
    );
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

            <a href="/" className="flex items-center gap-2">
              <img
                src="/trygrowth-icon.png"
                alt="TryGrowth"
                className="h-8 w-auto object-contain"
              />
              <span
                className="text-xl font-extrabold tracking-tight"
                style={{ color: AIRBNB_RED }}
              >
                TryGrowth
              </span>
            </a>
          </div>

          <div className="flex items-center gap-3 relative">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">Signed in</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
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

                  <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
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
        </div>
      </nav>

      {/* NEW NOTIFICATION TOAST */}
      {toast && (
        <div className="fixed right-4 top-20 z-[60] w-80 max-w-[calc(100vw-2rem)]">
          <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl">
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
              style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
            >
              <HiOutlineBell className="h-5 w-5" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900">{toast.title}</p>
              <p className="mt-0.5 text-xs text-gray-600">{toast.message}</p>
            </div>

            <button
              onClick={() => setToast(null)}
              aria-label="Dismiss"
              className="text-lg leading-none text-gray-400 hover:text-gray-700"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* LOGOUT CONFIRMATION MODAL */}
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
                className="block rounded-xl px-3 py-2.5"
                style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                href="/dashboard"
              >
                Dashboard
              </a>
              <a className="block rounded-xl px-3 py-2.5 hover:bg-gray-50" href="/orders">
                Orders
              </a>
              <a className="block rounded-xl px-3 py-2.5 hover:bg-gray-50" href="/wallet">
                Wallet
              </a>
              <a className="block rounded-xl px-3 py-2.5 hover:bg-gray-50" href="/profile">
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

      <div className="mx-auto max-w-7xl space-y-6 px-5 py-8 lg:px-8 lg:py-10">
        {dataError && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {dataError}
          </div>
        )}

        {/* GREETING + COMPACT BALANCE */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500">Welcome back</p>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {firstName ? `Hi, ${firstName}` : "Dashboard"}
            </h1>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white py-2.5 pl-4 pr-2.5 shadow-sm sm:justify-start">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-medium text-gray-500">Balance</p>

                <button
                  onClick={() => setBalanceHidden((value) => !value)}
                  className="text-[11px] font-semibold text-gray-400 hover:text-gray-700"
                >
                  {balanceHidden ? "Show" : "Hide"}
                </button>
              </div>

              {balance === null ? (
                <div className="mt-1 h-5 w-20 animate-pulse rounded bg-gray-100" />
              ) : (
                <p className="text-lg font-extrabold tabular-nums leading-tight">
                  {balanceHidden ? "••••••" : formatCurrency(balance)}
                </p>
              )}
            </div>

            <a
              href="/wallet"
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
              style={{ backgroundColor: AIRBNB_RED }}
            >
              Add funds
            </a>
          </div>
        </section>

        {/* SERVICES */}
        <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm lg:p-8">
          <div>
            <h2 className="text-lg font-extrabold">Services</h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Choose a service to get started.
            </p>
          </div>

          {/* First row — 4 CTAs */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dashboardServices.slice(0, 4).map(({ id, label, description, Icon, href }) => (
              <a
                key={id}
                href={href}
                className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-gray-300 hover:shadow-md focus:outline-none focus-visible:ring-2"
              >
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                >
                  <Icon className="text-lg" aria-hidden="true" />
                </span>

                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  {label}
                </h3>

                <p className="mt-1.5 flex-1 text-xs leading-5 text-gray-500">
                  {description}
                </p>

                <span
                  className="mt-4 text-xs font-semibold"
                  style={{ color: AIRBNB_RED }}
                >
                  Get started →
                </span>
              </a>
            ))}
          </div>

          {/* Second row — UGC */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dashboardServices.slice(4).map(({ id, label, description, Icon, href }) => (
              <a
                key={id}
                href={href}
                className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-gray-300 hover:shadow-md focus:outline-none focus-visible:ring-2"
              >
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                >
                  <Icon className="text-lg" aria-hidden="true" />
                </span>

                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  {label}
                </h3>

                <p className="mt-1.5 flex-1 text-xs leading-5 text-gray-500">
                  {description}
                </p>

                <span
                  className="mt-4 text-xs font-semibold"
                  style={{ color: AIRBNB_RED }}
                >
                  Get started →
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* STATS */}
        <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 shadow-sm sm:grid-cols-4">
          <StatCell
            label="Active campaigns"
            value={ordersLoading ? "—" : stats.active}
            empty={!ordersLoading && stats.active === 0}
          />
          <StatCell
            label="Completed"
            value={ordersLoading ? "—" : stats.completed}
            empty={!ordersLoading && stats.completed === 0}
          />
          <StatCell
            label="Total spent"
            value={ordersLoading ? "—" : formatCurrency(stats.spent)}
            empty={!ordersLoading && stats.spent === 0}
          />
          <StatCell
            label="Reach"
            value={ordersLoading ? "—" : formatCompact(stats.reach)}
            empty={!ordersLoading && stats.reach === 0}
          />
        </section>

        {/* RECENT ORDERS */}
        <section>
          <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold">Recent orders</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Your latest campaigns and their delivery.
                </p>
              </div>

              {hasOrders && (
                <a
                  href="/orders"
                  className="shrink-0 whitespace-nowrap text-sm font-semibold hover:underline"
                  style={{ color: AIRBNB_RED }}
                >
                  View all
                </a>
              )}
            </div>

            {ordersLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="h-24 animate-pulse rounded-2xl bg-gray-100"
                  />
                ))}
              </div>
            ) : !hasOrders ? (
              <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center">
                <p className="font-semibold">No orders yet</p>

                <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                  Pick a service above to start your first campaign. Orders
                  appear here as soon as they are placed.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => {
                  const platform = platformsById[order.platformId];
                  const Icon = platform?.Icon;
                  const progress = orderProgress(order);

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
                            {Icon ? (
                              <Icon
                                size={18}
                                color={platform.color}
                                aria-hidden="true"
                              />
                            ) : null}
                          </span>

                          <div>
                            <p className="font-semibold">{order.serviceName}</p>

                            <p className="text-xs text-gray-500">
                              {order.platformName} • {formatDate(order.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="font-bold">
                            {formatCurrency(order.amount)}
                          </p>

                          <span
                            className={`mt-1 inline-block rounded-lg px-2 py-0.5 text-xs font-semibold ${
                              statusStyles[order.status] ||
                              "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {statusLabels[order.status] || order.status}
                          </span>
                        </div>
                      </div>

                      {isActiveStatus(order.status) ||
                      order.status === ORDER_STATUS.COMPLETED ? (
                        <div className="mt-4">
                          <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${progress}%`,
                                backgroundColor: AIRBNB_RED,
                              }}
                            />
                          </div>

                          {order.unit?.includes("1,000") && (
                            <p className="mt-2 text-xs text-gray-500">
                              {Number(order.delivered || 0).toLocaleString()} of{" "}
                              {Number(order.quantity || 0).toLocaleString()}{" "}
                              delivered
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <p className="pb-2 text-center text-sm text-gray-500">
          Need help with a campaign?{" "}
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