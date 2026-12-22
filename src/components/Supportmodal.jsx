import { useEffect } from "react";

const AIRBNB_RED = "#FF385C";
const TELEGRAM_URL = "https://t.me/zaraqo";

export default function SupportModal({ open, onClose }) {
  // Close on Escape
  useEffect(() => {
    if (!open) return undefined;

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="support-title" className="text-xl font-extrabold">
              Contact support
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              We can help with orders, payments and anything else on your
              account.
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl p-2 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        <div className="mt-5 rounded-2xl bg-gray-50 p-4">
          <p className="text-sm font-semibold text-gray-900">
            Get a faster answer by including:
          </p>

          <ul className="mt-2 space-y-1.5 text-sm text-gray-600">
            <li>• Your order ID (shown on the Orders page)</li>
            <li>• Your payment or transfer reference, for wallet issues</li>
            <li>• The link to the post or profile you promoted</li>
          </ul>
        </div>

        <div className="mt-6 space-y-3">
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm font-bold text-white transition hover:opacity-90"
            style={{ backgroundColor: AIRBNB_RED }}
          >
            Message @zaraqo on Telegram
          </a>

          <a
            href="/#faq"
            className="flex w-full items-center justify-center rounded-xl border border-gray-300 bg-white px-5 py-3.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Read the FAQ first
          </a>
        </div>
      </div>
    </div>
  );
}