import { useEffect, useState } from "react";

const STORAGE_KEY = "zufom_cookie_consent_v1";
const CONSENT_VERSION = 1;

const DEFAULT_PREFERENCES = {
  essential: true,
  functional: false,
  analytics: false,
  marketing: false,
};

function readConsent() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return saved?.version === CONSENT_VERSION ? saved : null;
  } catch {
    return null;
  }
}

export default function CookieConsent() {
  const [visible, setVisible] = useState(() => !readConsent());
  const [customizing, setCustomizing] = useState(false);
  const [preferences, setPreferences] = useState(() => {
    const saved = readConsent();
    return saved?.preferences || DEFAULT_PREFERENCES;
  });

  useEffect(() => {
    function openSettings() {
      const saved = readConsent();
      setPreferences(saved?.preferences || DEFAULT_PREFERENCES);
      setCustomizing(true);
      setVisible(true);
    }

    window.addEventListener("zufom:open-cookie-settings", openSettings);
    return () =>
      window.removeEventListener("zufom:open-cookie-settings", openSettings);
  }, []);

  function savePreferences(nextPreferences) {
    const consent = {
      version: CONSENT_VERSION,
      preferences: {
        ...nextPreferences,
        essential: true,
      },
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch (error) {
      console.error("Unable to save cookie preferences:", error);
    }

    setPreferences(consent.preferences);
    setVisible(false);
    setCustomizing(false);

    // Other app code can listen for this event before enabling optional tracking.
    window.dispatchEvent(
      new CustomEvent("zufom:consent-updated", { detail: consent })
    );
  }

  function updatePreference(category, value) {
    setPreferences((current) => ({ ...current, [category]: value }));
  }

  if (!visible) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[100] bg-black/30"
        aria-hidden="true"
        onClick={() => {
          if (customizing) setCustomizing(false);
        }}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="zufom-cookie-title"
        className="fixed bottom-4 left-4 right-4 z-[101] mx-auto max-h-[85vh] max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:bottom-6 sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="zufom-cookie-title" className="text-lg font-semibold text-gray-900">
              Your privacy matters to us
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-600">
              ZUFOM uses essential storage to keep the platform working. With
              your permission, we may also use optional technologies to remember
              preferences, understand site usage, and measure marketing.
            </p>
          </div>
          {customizing && (
            <button
              type="button"
              onClick={() => setCustomizing(false)}
              aria-label="Close cookie preferences"
              className="rounded-lg px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100"
            >
              ×
            </button>
          )}
        </div>

        {customizing ? (
          <div className="mt-5 space-y-3">
            <CookiePreference
              title="Essential"
              description="Required for core functions such as security and sign-in. These are always active."
              checked
              disabled
            />
            <CookiePreference
              title="Functional"
              description="Remember choices and preferences to make the site easier to use."
              checked={preferences.functional}
              onChange={(value) => updatePreference("functional", value)}
            />
            <CookiePreference
              title="Analytics"
              description="Help us understand how visitors use ZUFOM so we can improve it."
              checked={preferences.analytics}
              onChange={(value) => updatePreference("analytics", value)}
            />
            <CookiePreference
              title="Marketing"
              description="Allow marketing measurement and relevant advertising technologies, if used."
              checked={preferences.marketing}
              onChange={(value) => updatePreference("marketing", value)}
            />
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => savePreferences(DEFAULT_PREFERENCES)}
                className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Reject Optional
              </button>
              <button
                type="button"
                onClick={() => savePreferences(preferences)}
                className="rounded-xl bg-[#FF385C] px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                Save My Choices
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-3 text-xs leading-5 text-gray-500">
              Read our{" "}
              <a href="/privacy-policy.html" className="font-medium text-[#FF385C] underline">
                Privacy Policy
              </a>{" "}
              to learn more. You can change your choices at any time using Cookie
              Settings in the website footer.
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => savePreferences(DEFAULT_PREFERENCES)}
                className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Reject Optional
              </button>
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Customize
              </button>
              <button
                type="button"
                onClick={() => savePreferences({
                  essential: true,
                  functional: true,
                  analytics: true,
                  marketing: true,
                })}
                className="rounded-xl bg-[#FF385C] px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
              >
                Accept All
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

function CookiePreference({ title, description, checked, disabled = false, onChange }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-gray-200 p-4">
      <span>
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-gray-500">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 accent-[#FF385C]"
      />
    </label>
  );
}
