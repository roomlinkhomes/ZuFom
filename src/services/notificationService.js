import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../firebase";

/**
 * Create a notification for a user
 */
export async function createNotification({
  uid,
  title,
  message,
  type = "info", // "success" | "error" | "info" | "warning"
}) {
  if (!uid) return;
  try {
    await addDoc(collection(db, "notifications"), {
      uid,
      title,
      message,
      type,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}

/**
 * Real-time listener for user notifications
 */
export function subscribeToNotifications(uid, onUpdate, onError) {
  if (!uid) {
    if (typeof onUpdate === "function") onUpdate([]);
    return () => {};
  }

  try {
    const q = query(
      collection(db, "notifications"),
      where("uid", "==", uid),
      orderBy("createdAt", "desc")
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        if (typeof onUpdate === "function") onUpdate(list);
      },
      (err) => {
        console.error("Notifications query error:", err);
        if (typeof onError === "function") onError(err);
        if (typeof onUpdate === "function") onUpdate([]);
      }
    );
  } catch (err) {
    console.error("Error setting up notification listener:", err);
    if (typeof onUpdate === "function") onUpdate([]);
    return () => {};
  }
}

/**
 * Mark a notification as read
 */
export async function markNotificationAsRead(uid, notificationId) {
  if (!notificationId) return;
  try {
    const notifRef = doc(db, "notifications", notificationId);
    await updateDoc(notifRef, { read: true });
  } catch (err) {
    console.error("Error marking notification as read:", err);
  }
}
