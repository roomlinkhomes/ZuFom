import { useEffect } from "react";

const GA_ID = import.meta.env.VITE_GA4_MEASUREMENT_ID;
const CONSENT_KEY = "zufom_cookie_consent_v1";

function getAnalyticsConsent() {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);

    if (!saved) return false;

    const consent = JSON.parse(saved);

    return (
      consent.version === 1 &&
      consent.preferences?.analytics === true
    );
  } catch {
    return false;
  }
}

function loadGoogleAnalytics() {
  if (!GA_ID) return;

  window[`ga-disable-${GA_ID}`] = false;

  if (window.gtag) {
    window.gtag("consent", "update", {
      analytics_storage: "granted",
    });

    return;
  }

  window.dataLayer = window.dataLayer || [];

  window.gtag = function () {
    window.dataLayer.push(arguments);
  };

  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });

  window.gtag("js", new Date());

  window.gtag("config", GA_ID);

  const script = document.createElement("script");

  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;

  document.head.appendChild(script);
}

function disableGoogleAnalytics() {
  if (!GA_ID) return;

  window[`ga-disable-${GA_ID}`] = true;

  if (window.gtag) {
    window.gtag("consent", "update", {
      analytics_storage: "denied",
    });
  }
}

export default function ConsentTracking() {
  useEffect(() => {
    const updateTracking = () => {
      if (getAnalyticsConsent()) {
        loadGoogleAnalytics();
      } else {
        disableGoogleAnalytics();
      }
    };

    updateTracking();

    window.addEventListener(
      "zufom:consent-updated",
      updateTracking
    );

    return () => {
      window.removeEventListener(
        "zufom:consent-updated",
        updateTracking
      );
    };
  }, []);

  return null;
}