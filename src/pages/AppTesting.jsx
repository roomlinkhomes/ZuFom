import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  FaAndroid,
  FaApple,
  FaCheck,
  FaMobileAlt,
  FaTelegramPlane,
} from "react-icons/fa";
import { auth } from "../firebase";
import { subscribeToWallet } from "../services/dashboardService";
import { createServiceOrder } from "../services/serviceOrders";
import SupportModal from "../components/SupportModal";

const AIRBNB_RED = "#FF385C";
const SUPPORT_TELEGRAM = "zaraqo";

// ---- Packages & prices (NGN). Change them here and the page updates. ----
const PACKAGES = [
  {
    id: "starter",
    name: "Starter",
    testers: 12,
    days: 14,
    price: 100,
    tagline: "The standard 12-tester, 14-day closed test.",
  },
  {
    id: "growth",
    name: "Growth",
    testers: 20,
    days: 16,
    price: 120000,
    tagline: "More testers, more devices, more feedback.",
    popular: true,
  },
  {
    id: "professional",
    name: "Professional",
    testers: 30,
    days: 8,
    price: 165000,
    tagline: "Our widest coverage for serious launches.",
  },
];

const APP_PLATFORMS = {
  android: {
    label: "Android",
    Icon: FaAndroid,
    linkLabel: "Play Store testing link",
    placeholder: "https://play.google.com/apps/testing/…",
  },
  ios: {
    label: "iOS",
    Icon: FaApple,
    linkLabel: "TestFlight link",
    placeholder: "https://testflight.apple.com/join/…",
  },
};

const STEPS = [
  { title: "Choose a package", text: "Pick how many testers and for how long." },
  { title: "Share your app link", text: "Give us your testing link and a few details." },
  { title: "Track your order", text: "Follow progress from your Orders page." },
];

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const formatCurrency = (amount) => currency.format(Number(amount || 0));

function isHttpUrl(value) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function AppTesting() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [balance, setBalance] = useState(null);

  const [selected, setSelected] = useState(null);
  const [appPlatform, setAppPlatform] = useState("android");
  const [appName, setAppName] = useState("");
  const [link, setLink] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [placed, setPlaced] = useState(false);
  // Everything about the order that was just placed, kept so the Telegram
  // message can be pre-filled even after the form fields are cleared.
  const [placedOrder, setPlacedOrder] = useState(null);
  const [copied, setCopied] = useState(false);

  const [showSupport, setShowSupport] = useState(false);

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

    const unsubscribe = subscribeToWallet(user.uid, setBalance, (err) =>
      console.error(err)
    );

    return () => unsubscribe();
  }, [user]);

  // Close the order form with Escape
  useEffect(() => {
    if (!selected) return undefined;

    function onKeyDown(event) {
      if (event.key === "Escape") closeOrder();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, submitting]);

  const remaining = useMemo(
    () => (selected ? (balance ?? 0) - selected.price : 0),
    [balance, selected]
  );

  const linkValid = isHttpUrl(link);
  const canSubmit =
    !!selected &&
    appName.trim().length >= 2 &&
    linkValid &&
    balance !== null &&
    remaining >= 0 &&
    !submitting;

  function openOrder(pkg) {
    setSelected(pkg);
    setAppPlatform("android");
    setAppName("");
    setLink("");
    setNotes("");
    setFormError("");
    setPlaced(false);
    setPlacedOrder(null);
    setCopied(false);
  }

  function closeOrder() {
    if (submitting) return;
    setSelected(null);
    setPlaced(false);
    setPlacedOrder(null);
    setCopied(false);
    setFormError("");
  }

  // The message that is sent to support. Nothing for the user to type.
  function buildSupportMessage(o) {
    return [
      "Hello TryGrowth support, I just placed an App Testing order.",
      "",
      `Order ID: ${o.orderId}`,
      `Package: ${o.packageName} (${o.testers} testers, ${o.days} days)`,
      `Amount paid: ${formatCurrency(o.price)}`,
      `App name: ${o.appName}`,
      `Platform: ${o.appPlatform === "ios" ? "iOS" : "Android"}`,
      `Testing link: ${o.link}`,
      o.notes ? `Notes: ${o.notes}` : null,
      o.email ? `Account email: ${o.email}` : null,
    ]
      .filter((line) => line !== null)
      .join("\n");
  }

  async function copySupportMessage(o) {
    try {
      await navigator.clipboard.writeText(buildSupportMessage(o));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }

  function sendToTelegram(o) {
    // Copy first: if Telegram opens without the text pre-filled (some
    // desktop setups do that), the user can simply paste.
    copySupportMessage(o);

    const url = `https://t.me/${SUPPORT_TELEGRAM}?text=${encodeURIComponent(
      buildSupportMessage(o)
    )}`;

    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function handleSubmit() {
    if (!canSubmit || !user) return;

    setFormError("");
    setSubmitting(true);

    try {
      const orderId = await createServiceOrder({
        uid: user.uid,
        category: "app_testing",
        platformId: "app-testing",
        platformName: "App Testing",
        serviceId: `app-testing-${selected.id}`,
        serviceName: `App Testing · ${selected.name} (${selected.testers} testers, ${selected.days} days)`,
        link: link.trim(),
        quantity: selected.testers,
        unit: "testers",
        amount: selected.price,
        details: {
          packageId: selected.id,
          testers: selected.testers,
          durationDays: selected.days,
          appPlatform,
          appName: appName.trim(),
          notes: notes.trim(),
        },
      });

      setPlacedOrder({
        orderId,
        packageName: selected.name,
        testers: selected.testers,
        days: selected.days,
        price: selected.price,
        appName: appName.trim(),
        appPlatform,
        link: link.trim(),
        notes: notes.trim(),
        email: user.email || "",
      });
      setPlaced(true);
    } catch (err) {
      console.error(err);

      const code = err?.code || "";

      setFormError(
        err.message === "INSUFFICIENT_FUNDS"
          ? "Your balance is too low for this package. Add funds and try again."
          : code === "permission-denied"
          ? "We could not place this order (permission-denied). You were not charged."
          : `We could not place this order. Try again in a moment.${
              code ? ` (${code})` : ""
            }`
      );
    } finally {
      setSubmitting(false);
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
          <p className="mt-3 text-sm text-gray-500">Opening app testing…</p>
        </div>
      </div>
    );
  }

  const PlatformIcon = APP_PLATFORMS[appPlatform].Icon;

  return (
    <main className="min-h-screen bg-[#f7f8f8] text-gray-900">
      {/* TOP BAR */}
      <nav className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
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

      <div className="mx-auto max-w-5xl space-y-12 px-5 py-8 sm:py-12">
        {/* HEADER */}
        <header className="max-w-2xl">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
          >
            <FaMobileAlt className="text-xl" aria-hidden="true" />
          </span>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
            App Testing
          </h1>

          <p className="mt-3 leading-7 text-gray-600">
            Get real people testing your Android or iOS app. Pick a package,
            share your testing link, and track the order from your account.
          </p>
        </header>

        {/* PACKAGES */}
        <section aria-labelledby="packages-title">
          <h2 id="packages-title" className="sr-only">
            Packages
          </h2>

          <div className="grid gap-5 md:grid-cols-3">
            {PACKAGES.map((pkg) => {
              return (
                <div
                  key={pkg.id}
                  className={`relative flex flex-col rounded-3xl border bg-white p-6 shadow-sm ${
                    pkg.popular ? "" : "border-gray-200"
                  }`}
                  style={
                    pkg.popular
                      ? {
                          borderColor: AIRBNB_RED,
                          boxShadow: `0 0 0 1px ${AIRBNB_RED}`,
                        }
                      : undefined
                  }
                >
                  {pkg.popular && (
                    <span
                      className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white"
                      style={{ backgroundColor: AIRBNB_RED }}
                    >
                      Most popular
                    </span>
                  )}

                  <h3 className="text-lg font-extrabold">{pkg.name}</h3>
                  <p className="mt-1 text-sm text-gray-500">{pkg.tagline}</p>

                  <p className="mt-6 text-4xl font-extrabold tabular-nums tracking-tight">
                    {formatCurrency(pkg.price)}
                  </p>

                  <ul className="mt-6 space-y-3 text-sm text-gray-700">
                    {[
                      `${pkg.testers} testers`,
                      `${pkg.days} days of testing`,
                      "Bug reports and feedback",
                      "Android or iOS apps",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <FaCheck
                          className="mt-1 shrink-0 text-xs"
                          style={{ color: AIRBNB_RED }}
                          aria-hidden="true"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => openOrder(pkg)}
                    className={`mt-8 w-full rounded-xl px-5 py-3.5 text-sm font-bold transition hover:opacity-90 ${
                      pkg.popular
                        ? "text-white"
                        : "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50"
                    }`}
                    style={
                      pkg.popular ? { backgroundColor: AIRBNB_RED } : undefined
                    }
                  >
                    Choose {pkg.name}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section aria-labelledby="how-title">
          <h2 id="how-title" className="text-xl font-extrabold">
            How it works
          </h2>

          <ol className="mt-6 grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                  style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                >
                  {index + 1}
                </span>

                <div>
                  <p className="font-semibold">{step.title}</p>
                  <p className="mt-1 text-sm leading-6 text-gray-600">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p className="pb-2 text-center text-sm text-gray-500">
          Questions about a package?{" "}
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

      {/* ORDER FORM */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeOrder}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-title"
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {placed ? (
              <div className="p-8 text-center">
                <span
                  className="mx-auto flex h-14 w-14 items-center justify-center rounded-full"
                  style={{ backgroundColor: "#FFF0F2", color: AIRBNB_RED }}
                >
                  <FaCheck className="text-xl" aria-hidden="true" />
                </span>

                <h2 id="order-title" className="mt-5 text-xl font-extrabold">
                  Order placed
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Your {selected.name} package for{" "}
                  <span className="font-semibold">{appName.trim()}</span> is in
                  the queue.
                </p>

                {placedOrder && (
                  <>
                    <div className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-4 text-left text-xs leading-5 text-gray-600">
                      <p>
                        <span className="font-semibold text-gray-800">
                          Order ID:
                        </span>{" "}
                        <span className="break-all">{placedOrder.orderId}</span>
                      </p>
                      <p>
                        <span className="font-semibold text-gray-800">App:</span>{" "}
                        {placedOrder.appName} (
                        {placedOrder.appPlatform === "ios" ? "iOS" : "Android"})
                      </p>
                      <p className="truncate">
                        <span className="font-semibold text-gray-800">Link:</span>{" "}
                        {placedOrder.link}
                      </p>
                    </div>

                    <p className="mt-4 text-sm leading-6 text-gray-600">
                      One last step: send these details to our support team on
                      Telegram so we can start your test. Everything is filled in
                      for you. Just tap send.
                    </p>

                    <button
                      onClick={() => sendToTelegram(placedOrder)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition hover:opacity-90"
                      style={{ backgroundColor: "#229ED9" }}
                    >
                      <FaTelegramPlane aria-hidden="true" />
                      Send order details on Telegram
                    </button>

                    <button
                      onClick={() => copySupportMessage(placedOrder)}
                      className="mt-2 w-full text-xs font-semibold text-gray-500 hover:text-gray-800"
                    >
                      {copied
                        ? "Copied. Paste it in the chat"
                        : "Telegram didn't fill it in? Copy the details"}
                    </button>
                  </>
                )}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={closeOrder}
                    className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Done
                  </button>

                  <a
                    href="/orders"
                    className="flex-1 rounded-xl px-4 py-3 text-center text-sm font-bold text-white transition hover:opacity-90"
                    style={{ backgroundColor: AIRBNB_RED }}
                  >
                    View my orders
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
                  <div>
                    <h2 id="order-title" className="text-xl font-extrabold">
                      {selected.name} package
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {selected.testers} testers · {selected.days} days ·{" "}
                      {formatCurrency(selected.price)}
                    </p>
                  </div>

                  <button
                    onClick={closeOrder}
                    aria-label="Close"
                    className="rounded-xl p-2 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-5 p-6">
                  {/* APP PLATFORM */}
                  <div>
                    <span className="mb-2 block text-sm font-semibold text-gray-700">
                      App platform
                    </span>

                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(APP_PLATFORMS).map(
                        ([key, { label, Icon }]) => {
                          const active = appPlatform === key;

                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setAppPlatform(key)}
                              aria-pressed={active}
                              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
                                active ? "" : "border-gray-200 hover:bg-gray-50"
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
                              <Icon aria-hidden="true" />
                              {label}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* APP NAME */}
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                      App name
                    </span>

                    <input
                      type="text"
                      value={appName}
                      onChange={(event) => setAppName(event.target.value)}
                      maxLength={80}
                      placeholder="e.g. TryGrowth"
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:ring-4"
                    />
                  </label>

                  {/* LINK */}
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-gray-700">
                      <PlatformIcon aria-hidden="true" />
                      {APP_PLATFORMS[appPlatform].linkLabel}
                    </span>

                    <input
                      type="url"
                      value={link}
                      onChange={(event) => setLink(event.target.value)}
                      placeholder={APP_PLATFORMS[appPlatform].placeholder}
                      className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:ring-4"
                    />
                  </label>

                  {link.trim() && !linkValid && (
                    <p className="-mt-2 text-xs font-semibold text-red-600">
                      Paste the full link, starting with https://
                    </p>
                  )}

                  {/* NOTES */}
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Notes for testers{" "}
                      <span className="font-normal text-gray-400">(optional)</span>
                    </span>

                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder="Anything testers should know or try"
                      className="w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:ring-4"
                    />
                  </label>

                  {/* SUMMARY */}
                  <div className="rounded-2xl bg-gray-900 p-5 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-gray-400">Package price</p>
                        <p className="mt-1 text-2xl font-extrabold tabular-nums">
                          {formatCurrency(selected.price)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-gray-400">Wallet balance</p>
                        <p className="mt-1 font-bold tabular-nums">
                          {balance === null ? "…" : formatCurrency(balance)}
                        </p>
                      </div>
                    </div>

                    <div className="my-4 h-px bg-white/10" />

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400">Balance after this order</span>

                      <span
                        className={`font-bold tabular-nums ${
                          remaining < 0 ? "text-red-400" : "text-green-400"
                        }`}
                      >
                        {formatCurrency(Math.max(remaining, 0))}
                      </span>
                    </div>
                  </div>

                  {balance !== null && remaining < 0 && (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <span>
                        You need {formatCurrency(Math.abs(remaining))} more for
                        this package.
                      </span>

                      <a href="/wallet" className="shrink-0 font-bold underline">
                        Add funds
                      </a>
                    </div>
                  )}

                  {formError && (
                    <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {formError}
                    </p>
                  )}

                  <button
                    disabled={!canSubmit}
                    onClick={handleSubmit}
                    className="w-full rounded-xl px-5 py-3.5 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-gray-300"
                    style={canSubmit ? { backgroundColor: AIRBNB_RED } : undefined}
                  >
                    {submitting
                      ? "Placing order…"
                      : `Pay ${formatCurrency(selected.price)} from wallet`}
                  </button>

                  <p className="text-center text-xs text-gray-500">
                    Your wallet is charged right away and the order appears in
                    your Orders.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <SupportModal open={showSupport} onClose={() => setShowSupport(false)} />
    </main>
  );
}