// src/services/dashboardService.js
//
// Assumes ../firebase exports `db` (getFirestore instance) and `auth`.
// Firestore shape used here:
//   users/{uid}   -> { email, balance, createdAt, updatedAt }
//   users/{uid}/notifications/{id}
//                 -> { type, title, message, read, createdAt }  (written by the server)
//   orders/{id}   -> { uid, platformId, platformName, serviceId, serviceName,
//                      link, quantity, unit, amount, status, delivered, createdAt }
//   services/{id} -> synced from JAP (serviceId, name, category, retailNgnPer1k, min, max, ...)

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";

export const ORDER_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  RUNNING: "running",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

const ACTIVE_STATUSES = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.RUNNING,
];

export const isActiveStatus = (status) => ACTIVE_STATUSES.includes(status);

/** Creates the wallet document the first time a user lands on the dashboard. */
export async function ensureUserDocument(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    await setDoc(ref, {
      email: user.email ?? null,
      balance: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

/** Live balance. Returns an unsubscribe function. */
export function subscribeToWallet(uid, onChange, onError) {
  return onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      onChange(snap.exists() ? Number(snap.data().balance || 0) : 0);
    },
    onError
  );
}

/**
 * Live orders for this user. Sorted in memory on purpose — a where + orderBy
 * query would need a composite index before it returns anything.
 */
export function subscribeToOrders(uid, onChange, onError) {
  const q = query(collection(db, "orders"), where("uid", "==", uid));

  return onSnapshot(
    q,
    (snap) => {
      const orders = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
        );

      onChange(orders);
    },
    onError
  );
}

/**
 * Live notifications for this user (newest first, latest 20).
 * Notifications are created by the server (e.g. when funds land in the
 * wallet or an order status changes), never by the browser.
 */
export function subscribeToNotifications(uid, onChange, onError) {
  const q = query(
    collection(db, "users", uid, "notifications"),
    orderBy("createdAt", "desc"),
    limit(20)
  );

  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    onError
  );
}

/** Marks the given notification ids as read in one batch. */
export async function markNotificationsRead(uid, ids) {
  if (!ids.length) return;

  const batch = writeBatch(db);

  ids.forEach((id) => {
    batch.update(doc(db, "users", uid, "notifications", id), { read: true });
  });

  await batch.commit();
}

/**
 * Fetch all synced JAP services from Firestore (ordered by price).
 */
export async function fetchJapServices() {
  const q = query(collection(db, "services"), orderBy("retailNgnPer1k", "asc"));
  const snap = await getDocs(q);

  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  }));
}

/**
 * Charges the wallet and creates the order atomically, so a failed write can
 * never leave money deducted without an order (or the reverse).
 * Throws "INSUFFICIENT_FUNDS" if the balance does not cover the amount.
 */
export async function createOrder({
  uid,
  platformId,
  platformName,
  serviceId,
  serviceName,
  link,
  quantity,
  unit,
  amount,
}) {
  const userRef = doc(db, "users", uid);
  const orderRef = doc(collection(db, "orders"));

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    const balance = snap.exists() ? Number(snap.data().balance || 0) : 0;

    if (balance < amount) {
      throw new Error("INSUFFICIENT_FUNDS");
    }

    tx.set(
      userRef,
      { balance: balance - amount, updatedAt: serverTimestamp() },
      { merge: true }
    );

    tx.set(orderRef, {
      uid,
      platformId,
      platformName,
      serviceId,
      serviceName,
      link,
      quantity,
      unit,
      amount,
      status: ORDER_STATUS.PENDING,
      delivered: 0,
      createdAt: serverTimestamp(),
    });
  });

  return orderRef.id;
}

/** Totals for the stat row. Everything here comes from real orders. */
export function summariseOrders(orders) {
  return orders.reduce(
    (acc, order) => {
      const amount = Number(order.amount || 0);
      const delivered = Number(order.delivered || 0);

      if (isActiveStatus(order.status)) acc.active += 1;
      if (order.status === ORDER_STATUS.COMPLETED) acc.completed += 1;
      if (order.status !== ORDER_STATUS.CANCELLED) acc.spent += amount;

      acc.reach += delivered;

      return acc;
    },
    { active: 0, completed: 0, spent: 0, reach: 0 }
  );
}