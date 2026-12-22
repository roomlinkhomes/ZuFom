// src/utils/emailValidation.js

const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.uk",
  "yahoo.fr",
  "outlook.com",
  "hotmail.com",
  "hotmail.co.uk",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "protonmail.ch",
  "zoho.com",
  "yandex.com",
  "mail.com",
  "gmx.com",
  "gmx.net",
  "ymail.com",
  "inbox.com",
]);

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function getEmailDomain(email) {
  const normalized = normalizeEmail(email);
  const atIndex = normalized.lastIndexOf("@");
  if (atIndex === -1) return "";
  return normalized.slice(atIndex + 1);
}

export function isValidEmailFormat(email) {
  const normalized = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
}

export function isFreeEmailDomain(email) {
  const domain = getEmailDomain(email);
  return domain ? FREE_EMAIL_DOMAINS.has(domain) : false;
}

export function isBusinessEmail(email) {
  if (!isValidEmailFormat(email)) return false;
  return !isFreeEmailDomain(email);
}

export function validateWorkEmail(email, { required = true } = {}) {
  const normalized = normalizeEmail(email);

  if (!normalized) {
    return required
      ? { valid: false, reason: "Please enter a company or work email address." }
      : { valid: true, reason: "" };
  }

  if (!isValidEmailFormat(normalized)) {
    return { valid: false, reason: "Please enter a valid email address." };
  }

  if (isFreeEmailDomain(normalized)) {
    return {
      valid: false,
      reason:
        "Use a company domain email instead of a free provider (Gmail, Yahoo, Outlook, iCloud, etc.).",
    };
  }

  return { valid: true, reason: "" };
}