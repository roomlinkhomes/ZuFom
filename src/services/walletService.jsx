import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  limit,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import { db, app } from "../firebase"; // adjust path if needed

const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
// If you use Create React App instead of Vite, use:
// const PAYSTACK_PUBLIC_KEY = process.env.REACT_APP_PAYSTACK_PUBLIC_KEY;

export const TX_STATUS = {
  SUCCESS: "success",
  PENDING: "pending",
  FAILED: "failed",
};

/**
 * Opens Paystack popup → on success calls Cloud Function to verify & credit wallet
 */
export async function payWithPaystack({ uid, email, amount }) {
  if (!uid || !email || !amount) {
    throw new Error("Missing required payment data");
  }

  if (!PAYSTACK_PUBLIC_KEY) {
    throw new Error("Paystack public key is not configured");
  }

  if (!window.PaystackPop) {
    throw new Error("Paystack script not loaded. Please refresh the page.");
  }

  const amountInKobo = Math.round(Number(amount) * 100);

  return new Promise((resolve, reject) => {
    let settled = false;

    const handler = window.PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY,
      email,
      amount: amountInKobo,
      currency: "NGN",
      metadata: {
        uid,
        custom_fields: [
          {
            display_name: "User ID",
            variable_name: "uid",
            value: uid,
          },
        ],
      },
      callback: function (response) {
        settled = true;

        const functions = getFunctions(app, "us-central1"); // match your Cloud Function region
        const verifyPayment = httpsCallable(functions, "verifyPaystackPayment");

        verifyPayment({
          reference: response.reference,
          amount: Number(amount), // send in Naira
        })
          .then((result) => {
            resolve(result.data);
          })
          .catch((err) => {
            console.error("Verification failed:", err);
            reject(
              new Error(
                err.message ||
                  "Payment received but verification failed. Contact support with your reference."
              )
            );
          });
      },
      onClose: function () {
        if (!settled) {
          reject(new Error("CANCELLED"));
        }
      },
    });

    handler.openIframe();
  });
}

/**
 * Live subscription to user's transactions
 */
export function subscribeToTransactions(uid, onData, onError) {
  if (!uid) return () => {};

  const q = query(
    collection(db, "transactions"),
    where("uid", "==", uid),
    orderBy("createdAt", "desc"),
    limit(30)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      onData(list);
    },
    (err) => {
      console.error("subscribeToTransactions error:", err);
      if (onError) onError(err);
    }
  );
}