const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const admin = require("firebase-admin");
const axios = require("axios");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

const paystackSecret = defineSecret("PAYSTACK_SECRET_KEY");
const zohoAppPassword = defineSecret("ZOHO_APP_PASSWORD");

// =====================================================
// ZOHO SMTP CONFIGURATION
// Using the same SMTP host and SSL configuration as RoomLink.
// Confirm this hostname in the Zoho Mail server settings.
// =====================================================

const ZOHO_SMTP_HOST = process.env.ZOHO_SMTP_HOST || "smtp.zoho.com";
const ZOHO_SMTP_PORT = Number(process.env.ZOHO_SMTP_PORT || 465);

function createZohoTransport() {
  const password = zohoAppPassword.value();

  if (!password || !password.trim()) {
    throw new Error("ZOHO_APP_PASSWORD is missing or empty.");
  }

  return nodemailer.createTransport({
    host: ZOHO_SMTP_HOST,
    port: ZOHO_SMTP_PORT,
    secure: ZOHO_SMTP_PORT === 465,

    auth: {
      user: "admin@zufom.com",
      pass: password.trim(),
    },

    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,

    tls: {
      minVersion: "TLSv1.2",
    },
  });
}

// =====================================================
// EMAIL CHANGE HELPERS
// =====================================================

function hashEmailChangeCode(uid, newEmail, code) {
  return crypto
    .createHash("sha256")
    .update(`${uid}:${newEmail}:${code}`)
    .digest("hex");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function getEmailDomain(email) {
  const normalized = normalizeEmail(email);
  const atIndex = normalized.lastIndexOf("@");

  if (atIndex === -1) return "";

  return normalized.slice(atIndex + 1);
}

// =====================================================
// SERVICE PACKAGES
// =====================================================

const SERVICE_PACKAGES = {
  starter: 100,
  "app-testing:starter": 100,
};

// =====================================================
// BUSINESS EMAIL VALIDATION
// =====================================================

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

function isBusinessEmail(email) {
  const normalized = normalizeEmail(email);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
    return false;
  }

  const domain = getEmailDomain(normalized);

  return domain ? !FREE_EMAIL_DOMAINS.has(domain) : false;
}

// =====================================================
// PAYSTACK PAYMENT VERIFICATION
// =====================================================

exports.verifyPaystackPayment = onCall(
  {
    secrets: [paystackSecret],
    region: "us-central1",
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to verify a payment."
      );
    }

    const { reference, amount } = request.data || {};
    const uid = request.auth.uid;

    if (!reference || amount === undefined || amount === null) {
      throw new HttpsError(
        "invalid-argument",
        "Missing payment reference or amount."
      );
    }

    const secretKey = paystackSecret.value();

    if (!secretKey) {
      throw new HttpsError(
        "failed-precondition",
        "Paystack secret key is not configured."
      );
    }

    console.log(
      `[verifyPaystackPayment] uid=${uid}, reference=${reference}, clientAmount=${amount}`
    );

    let paystackData;

    try {
      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: {
            Authorization: `Bearer ${secretKey}`,
          },
          timeout: 10000,
        }
      );

      paystackData = response.data;
    } catch (err) {
      console.error(
        "[verifyPaystackPayment] Paystack API error:",
        err.response?.data || err.message
      );

      throw new HttpsError(
        "internal",
        "Could not verify payment with Paystack."
      );
    }

    if (!paystackData?.status || paystackData.data?.status !== "success") {
      console.warn(
        "[verifyPaystackPayment] Payment not successful:",
        paystackData?.data?.status
      );

      throw new HttpsError(
        "failed-precondition",
        "Payment was not successful."
      );
    }

    const paidAmount = Number(paystackData.data.amount) / 100;
    const clientAmount = Number(amount);

    console.log(
      `[verifyPaystackPayment] paidAmount=${paidAmount}, clientAmount=${clientAmount}`
    );

    if (
      !Number.isFinite(clientAmount) ||
      Math.abs(paidAmount - clientAmount) > 1
    ) {
      console.error(
        `[verifyPaystackPayment] Amount mismatch: paid=${paidAmount}, expected=${clientAmount}`
      );

      throw new HttpsError(
        "failed-precondition",
        `Paid amount (${paidAmount}) does not match expected amount (${clientAmount}).`
      );
    }

    return creditWallet({
      uid,
      amount: paidAmount,
      reference,
      method: "card",
      source: "client",
    });
  }
);

// =====================================================
// PAYSTACK WEBHOOK
// =====================================================

exports.paystackWebhook = onRequest(
  {
    secrets: [paystackSecret],
    region: "us-central1",
  },
  async (req, res) => {
    if (req.method !== "POST") {
      return res.status(405).send("Method Not Allowed");
    }

    const secretKey = paystackSecret.value();
    const signature = req.headers["x-paystack-signature"];

    const rawPayload = req.rawBody
      ? req.rawBody
      : JSON.stringify(req.body);

    const hash = crypto
      .createHmac("sha512", secretKey)
      .update(rawPayload)
      .digest("hex");

    if (hash !== signature) {
      console.warn("[paystackWebhook] Invalid signature");

      return res.status(401).send("Invalid signature");
    }

    const event = req.body;

    if (event.event !== "charge.success") {
      console.log(`[paystackWebhook] Ignoring event: ${event.event}`);

      return res.status(200).send("Ignored");
    }

    const data = event.data || {};
    const reference = data.reference;
    const paidAmount = Number(data.amount) / 100;

    const metadata = data.metadata || {};
    const uid = metadata.uid || metadata.userId;

    if (!uid) {
      console.error(
        "[paystackWebhook] No uid found in metadata for reference:",
        reference
      );

      return res.status(400).send("Missing user id in metadata");
    }

    console.log(
      `[paystackWebhook] Processing reference=${reference}, uid=${uid}, amount=${paidAmount}`
    );

    try {
      await creditWallet({
        uid,
        amount: paidAmount,
        reference,
        method: data.channel || "card",
        source: "webhook",
      });

      return res.status(200).send("OK");
    } catch (err) {
      console.error("[paystackWebhook] Error crediting wallet:", err);

      return res.status(500).send("Internal error");
    }
  }
);

// =====================================================
// SHARED WALLET CREDIT LOGIC
// =====================================================

async function creditWallet({
  uid,
  amount,
  reference,
  method,
  source,
}) {
  const txRef = db.collection("transactions").doc(reference);
  const userRef = db.collection("users").doc(uid);

  try {
    const result = await db.runTransaction(async (t) => {
      const txDoc = await t.get(txRef);

      if (txDoc.exists) {
        console.log(
          `[creditWallet] Already processed reference=${reference} (source=${source})`
        );

        return {
          success: true,
          message: "Payment already credited",
          amount,
          reference,
          alreadyCredited: true,
        };
      }

      t.set(txRef, {
        uid,
        amount,
        method,
        status: "success",
        type: "topup",
        reference,
        source,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      t.set(
        userRef,
        {
          balance: admin.firestore.FieldValue.increment(amount),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );

      return {
        success: true,
        message: "Wallet credited successfully",
        amount,
        reference,
        alreadyCredited: false,
      };
    });

    console.log(
      `[creditWallet] Success for reference=${reference}:`,
      result.message
    );

    return result;
  } catch (err) {
    console.error(
      `[creditWallet] Transaction failed for reference=${reference}:`,
      err
    );

    const error = new Error(
      "Failed to credit wallet. Please contact support."
    );

    error.code = "internal";

    throw error;
  }
}

// =====================================================
// PLACE SERVICE ORDER
// =====================================================

exports.placeServiceOrder = onCall(
  {
    region: "us-central1",
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to place an order."
      );
    }

    if (!request.auth.token.email_verified) {
      throw new HttpsError(
        "failed-precondition",
        "Verify your email first."
      );
    }

    const {
      category,
      packageId,
      link,
      details = {},
    } = request.data || {};

    const uid = request.auth.uid;

    if (!category || !packageId || !link) {
      throw new HttpsError(
        "invalid-argument",
        "Missing required order details."
      );
    }

    const normalizedCategory = String(category).trim().toLowerCase();

    const normalizedPackageId = String(packageId).trim().toLowerCase();

    const price =
      SERVICE_PACKAGES[`${normalizedCategory}:${normalizedPackageId}`] ??
      SERVICE_PACKAGES[normalizedPackageId];

    if (!Number.isFinite(price) || price <= 0) {
      throw new HttpsError(
        "invalid-argument",
        `Unknown package: ${packageId}`
      );
    }

    const userRef = db.collection("users").doc(uid);
    const orderRef = db.collection("orders").doc();

    try {
      const orderId = await db.runTransaction(async (t) => {
        const userDoc = await t.get(userRef);
        const userData = userDoc.data() || {};

        const balance = Number(userData.balance || 0);

        const submittedWorkEmail = normalizeEmail(details?.workEmail);

        const profileWorkEmail = normalizeEmail(userData.workEmail);

        const authEmail = normalizeEmail(
          request.auth.token.email || userData.email
        );

        const effectiveWorkEmail =
          submittedWorkEmail ||
          profileWorkEmail ||
          (userData.accountType === "business" &&
          isBusinessEmail(authEmail)
            ? authEmail
            : "");

        if (normalizedCategory === "reviews") {
          if (
            !effectiveWorkEmail ||
            !isBusinessEmail(effectiveWorkEmail)
          ) {
            throw new HttpsError(
              "failed-precondition",
              "A valid company or work email is required for review orders (free providers like Gmail, Yahoo, or Outlook are not accepted)."
            );
          }
        }

        if (balance < price) {
          throw new HttpsError(
            "failed-precondition",
            "INSUFFICIENT_FUNDS"
          );
        }

        const userUpdate = {
          balance: admin.firestore.FieldValue.increment(-price),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };

        if (effectiveWorkEmail && !profileWorkEmail) {
          userUpdate.workEmail = effectiveWorkEmail;
        }

        t.set(userRef, userUpdate, { merge: true });

        t.set(orderRef, {
          uid,
          accountType: userData.accountType || "individual",
          category: normalizedCategory,
          packageId: String(packageId),
          price,
          link: String(link).trim(),
          workEmail: effectiveWorkEmail,

          details: {
            appName: String(details?.appName || "").trim(),
            appPlatform: String(details?.appPlatform || "").trim(),
            workEmail: effectiveWorkEmail,
            notes: String(details?.notes || "").trim(),
          },

          status: "pending",

          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return orderRef.id;
      });

      return { orderId };
    } catch (err) {
      if (err instanceof HttpsError) {
        throw err;
      }

      console.error(
        "[placeServiceOrder] Transaction failed:",
        err
      );

      throw new HttpsError(
        "internal",
        "Could not place this order. Try again in a moment."
      );
    }
  }
);

// =====================================================
// SEND EMAIL CHANGE VERIFICATION CODE
// =====================================================

exports.sendEmailChangeCode = onCall(
  {
    secrets: [zohoAppPassword],
    region: "us-central1",
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Sign in required."
      );
    }

    const uid = request.auth.uid;

    const newEmail = normalizeEmail(request.data?.newEmail);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newEmail)) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid email address."
      );
    }

    const currentEmail = normalizeEmail(request.auth.token.email);

    if (currentEmail && newEmail === currentEmail) {
      throw new HttpsError(
        "invalid-argument",
        "That is already your current email."
      );
    }

    // Generate a cryptographically secure six-digit code.
    const code = String(
      crypto.randomInt(100000, 1000000)
    );

    const expiresAt = Date.now() + 15 * 60 * 1000;

    const userRef = db.collection("users").doc(uid);

    const secretRef = userRef
      .collection("private")
      .doc("emailChange");

    // Save the pending email and hashed verification code.
    await Promise.all([
      userRef.set(
        {
          pendingEmail: newEmail,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),

      secretRef.set({
        pendingEmail: newEmail,
        codeHash: hashEmailChangeCode(uid, newEmail, code),
        expiresAt,
        attempts: 0,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }),
    ]);

    let transport;

    try {
      console.log(
        `[sendEmailChangeCode] Connecting to Zoho SMTP host=${ZOHO_SMTP_HOST}, port=${ZOHO_SMTP_PORT}`
      );

      transport = createZohoTransport();

      // Test the SMTP connection and authentication.
      await transport.verify();

      console.log(
        "[sendEmailChangeCode] Zoho SMTP authentication successful."
      );

      const info = await transport.sendMail({
        from: '"ZuFom" <admin@zufom.com>',
        to: newEmail,

        subject: "Verify your new ZuFom email address",

        text: `Your ZuFom verification code is ${code}. It expires in 15 minutes.`,

        html: `
          <div style="font-family: Arial, Helvetica, sans-serif; max-width: 520px; margin: auto; padding: 25px; border: 1px solid #eee; border-radius: 12px;">
            <h2 style="color: #ff385c;">Verify your ZuFom email</h2>

            <p>Hello,</p>

            <p>You requested to change the email address associated with your ZuFom account.</p>

            <p>Your six-digit verification code is:</p>

            <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; padding: 20px; background: #f7f7f7; border-radius: 8px;">
              ${code}
            </div>

            <p>This code expires in 15 minutes.</p>

            <p>If you did not request this change, you can ignore this email.</p>

            <hr style="border: 0; border-top: 1px solid #eee; margin-top: 25px;" />

            <p style="font-size: 12px; color: #888;">
              © 2026 ZuFom. All rights reserved.
            </p>
          </div>
        `,
      });

      console.log(
        `[sendEmailChangeCode] Email accepted by SMTP. Message ID=${info.messageId}`
      );

      return {
        ok: true,
        pendingEmail: newEmail,
      };
    } catch (err) {
      console.error(
        "[sendEmailChangeCode] SMTP failure:",
        {
          message: err.message,
          code: err.code,
          responseCode: err.responseCode,
          command: err.command,
          response: err.response,
        }
      );

      // Remove stale pending-email information if delivery fails.
      try {
        await Promise.all([
          userRef.set(
            {
              pendingEmail: admin.firestore.FieldValue.delete(),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          ),

          secretRef.delete(),
        ]);

        console.log(
          "[sendEmailChangeCode] Cleaned up failed email-change request."
        );
      } catch (cleanupError) {
        console.error(
          "[sendEmailChangeCode] Cleanup failed:",
          cleanupError
        );
      }

      throw new HttpsError(
        "internal",
        "Could not send verification email via Zoho SMTP."
      );
    } finally {
      if (transport) {
        transport.close();
      }
    }
  }
);

// =====================================================
// VERIFY EMAIL CHANGE CODE
// =====================================================

exports.verifyEmailChange = onCall(
  {
    region: "us-central1",
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Sign in required."
      );
    }

    const uid = request.auth.uid;

    const code = String(request.data?.code || "").trim();

    if (!/^\d{6}$/.test(code)) {
      throw new HttpsError(
        "invalid-argument",
        "Enter the 6-digit code."
      );
    }

    const userRef = db.collection("users").doc(uid);

    const secretRef = userRef
      .collection("private")
      .doc("emailChange");

    const snap = await secretRef.get();

    if (!snap.exists) {
      throw new HttpsError(
        "failed-precondition",
        "No pending email change found."
      );
    }

    const data = snap.data() || {};

    if ((data.attempts || 0) >= 5) {
      throw new HttpsError(
        "resource-exhausted",
        "Too many attempts. Request a new code."
      );
    }

    if (Date.now() > (data.expiresAt || 0)) {
      throw new HttpsError(
        "deadline-exceeded",
        "Verification code expired."
      );
    }

    const submittedHash = hashEmailChangeCode(
      uid,
      data.pendingEmail,
      code
    );

    const expectedHash = String(data.codeHash || "");

    const submittedBuffer = Buffer.from(submittedHash, "hex");

    const expectedBuffer = Buffer.from(expectedHash, "hex");

    const isValidCode =
      submittedBuffer.length === expectedBuffer.length &&
      submittedBuffer.length > 0 &&
      crypto.timingSafeEqual(
        submittedBuffer,
        expectedBuffer
      );

    if (!isValidCode) {
      await secretRef.set(
        {
          attempts: admin.firestore.FieldValue.increment(1),
        },
        { merge: true }
      );

      throw new HttpsError(
        "permission-denied",
        "Invalid verification code."
      );
    }

    const targetEmail = normalizeEmail(data.pendingEmail);

    if (!targetEmail) {
      throw new HttpsError(
        "failed-precondition",
        "Pending email address is missing."
      );
    }

    try {
      await admin.auth().updateUser(uid, {
        email: targetEmail,
        emailVerified: true,
      });
    } catch (err) {
      if (err.code === "auth/email-already-exists") {
        throw new HttpsError(
          "already-exists",
          "That email is already in use."
        );
      }

      console.error(
        "[verifyEmailChange] updateUser error:",
        err
      );

      throw new HttpsError(
        "internal",
        "Could not update auth email."
      );
    }

    await Promise.all([
      userRef.set(
        {
          email: targetEmail,

          pendingEmail: admin.firestore.FieldValue.delete(),

          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),

      secretRef.delete(),
    ]);

    console.log(
      `[verifyEmailChange] Email successfully updated for uid=${uid}`
    );

    return {
      ok: true,
      email: targetEmail,
    };
  }
);