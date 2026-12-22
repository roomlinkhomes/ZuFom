import { useEffect, useMemo, useState } from "react";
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
import { auth } from "../firebase";
import {
  ORDER_STATUS,
  isActiveStatus,
  subscribeToOrders,
} from "../services/dashboardService";
import LogoLoader from "../components/LogoLoader";

const AIRBNB_RED = "#FF385C";
const PAGE_SIZE = 20;

const platformsById = {
  instagram: { Icon: SiInstagram, color: "#E1306C" },
  facebook: { Icon: SiFacebook, color: "#1877F2" },
  x: { Icon: SiX, color: "#000000" },
  youtube: { Icon: SiYoutube, color: "#FF0000" },
  tiktok: { Icon: SiTiktok, color: "#010101" },
  threads: { Icon: SiThreads, color: "#000000" },
  quora: { Icon: SiQuora, color: "#B92B27" },
  linkedin: { Icon: FaLinkedinIn, color: "#0A66C2" },
};

const statusLabels = {
  confirmed: "Confirmed",
  [ORDER_STATUS.PENDING]: "Queued",
  [ORDER_STATUS.PROCESSING]: "Processing",
  [ORDER_STATUS.RUNNING]: "Running",
  [ORDER_STATUS.COMPLETED]: "Completed",
  [ORDER_STATUS.CANCELLED]: "Cancelled",
};

const statusStyles = {
  confirmed: "bg-amber-50 text-amber-700",
  [ORDER_STATUS.PENDING]: "bg-gray-100 text-gray-700",
  [ORDER_STATUS.PROCESSING]: "bg-amber-50 text-amber-700",
  [ORDER_STATUS.RUNNING]: "bg-red-50 text-red-700",
  [ORDER_STATUS.COMPLETED]: "bg-blue-50 text-blue-700",
  [ORDER_STATUS.CANCELLED]: "bg-red-50 text-red-700",
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const formatCurrency = (amount) => currency.format(Number(amount || 0));

const formatDateTime = (timestamp) => {
  const date = timestamp?.toDate?.();
  if (!date) return "Just now";

  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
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

// "confirmed" is used by some manually-fulfilled orders; treat it as active.
const isActive = (status) => isActiveStatus(status) || status === "confirmed";

function matchesFilter(order, filter) {
  if (filter === "active") return isActive(order.status);
  if (filter === "completed") return order.status === ORDER_STATUS.COMPLETED;
  if (filter === "cancelled") return order.status === ORDER_STATUS.CANCELLED;
  return true;
}

export default function Orders() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);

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
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const unsubscribe = subscribeToOrders(
      user.uid,
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setLoading(false);
        setError("We could not load your orders. Refresh and try again.");
      }
    );

    return () => unsubscribe();
  }, [user]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      active: orders.filter((o) => matchesFilter(o, "active")).length,
      completed: orders.filter((o) => matchesFilter(o, "completed")).length,
      cancelled: orders.filter((o) => matchesFilter(o, "cancelled")).length,
    }),
    [orders]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (!matchesFilter(order, filter)) return false;
      if (!term) return true;

      return [order.serviceName, order.platformName, order.link, order.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [orders, filter, search]);

  const shown = filtered.slice(0, visible);

  // LOGO LOADER instead of red spinner
  if (!authChecked) {
    return <LogoLoader />;
  }

  return (
    <main className="min-h-screen bg-[#f7f8f8] text-gray-900">
      {/* TOP BAR */}
      <nav className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4">
          <a
            href="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-gray-700 hover:text-gray-900"
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ←
            </span>
            Dashboard
          </a>

          <a href="/" className="flex items-center gap-2">
            <img
              src="/trygrowth-icon.png"
              alt="TryGrowth"
              className="h-7 w-auto object-contain"
            />
            <span
              className="text-lg font-extrabold tracking-tight"
              style={{ color: AIRBNB_RED }}
            >
              TryGrowth
            </span>
          </a>
        </div>
      </nav>

      <div className="mx-auto max-w-4xl px-5 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-extrabold sm:text-3xl">Order history</h1>
          <p className="mt-1 text-sm text-gray-500">
            Every campaign you have placed, with live delivery progress.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        )}

        {/* FILTERS */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map(({ id, label }) => {
            const active = filter === id;

            return (
              <button
                key={id}
                onClick={() => {
                  setFilter(id);
                  setVisible(PAGE_SIZE);
                }}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active ? "" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
                style={
                  active
                    ? {
                        borderColor: AIRBNB_RED,
                        backgroundColor: "#FFF0F2",
                        color: AIRBNB_RED,
                      }
                    : undefined
                }
              >
                {label}
                <span className="ml-1.5 text-xs opacity-70">{counts[id]}</span>
              </button>
            );
          })}
        </div>

        {/* SEARCH */}
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setVisible(PAGE_SIZE);
          }}
          placeholder="Search by service, platform, link or order ID"
          className="mt-4 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:ring-4"
        />

        {/* LIST */}
        <div className="mt-6">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((key) => (
                <div
                  key={key}
                  className="h-28 animate-pulse rounded-2xl bg-gray-100"
                />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <p className="font-semibold">No orders yet</p>

              <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
                Your campaigns will show up here as soon as you place your first
                order.
              </p>

              <a
                href="/dashboard"
                className="mt-6 inline-block rounded-xl px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
                style={{ backgroundColor: AIRBNB_RED }}
              >
                Start a campaign
              </a>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-12 text-center">
              <p className="font-semibold">No matching orders</p>
              <p className="mt-1 text-sm text-gray-500">
                Try a different filter or search term.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {shown.map((order) => {
                const platform = platformsById[order.platformId];
                const Icon = platform?.Icon;
                const progress = orderProgress(order);
                const showProgress =
                  isActive(order.status) ||
                  order.status === ORDER_STATUS.COMPLETED;
                const safeLink = /^https?:\/\//i.test(order.link || "")
                  ? order.link
                  : null;

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-50">
                          {Icon ? (
                            <Icon
                              size={20}
                              color={platform.color}
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>

                        <div className="min-w-0">
                          <p className="font-semibold leading-snug">
                            {order.serviceName}
                          </p>

                          <p className="mt-0.5 text-xs text-gray-500">
                            {order.platformName} • {formatDateTime(order.createdAt)}
                          </p>

                          <p className="mt-0.5 text-[11px] text-gray-400">
                            Order ID: {order.id}
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="font-bold tabular-nums">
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

                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block truncate text-xs font-medium hover:underline"
                        style={{ color: AIRBNB_RED }}
                      >
                        {order.link}
                      </a>
                    )}

                    {showProgress && (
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

                        <p className="mt-2 text-xs text-gray-500">
                          {Number(order.delivered || 0).toLocaleString()} of{" "}
                          {Number(order.quantity || 0).toLocaleString()}{" "}
                          delivered
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}

              {filtered.length > visible && (
                <button
                  onClick={() => setVisible((count) => count + PAGE_SIZE)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Load more
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}