export async function createServiceOrder({ category, link, details = {} }) {
  const [{ getAuth }, { getFunctions, httpsCallable }] = await Promise.all([
    import("firebase/auth"),
    import("firebase/functions"),
  ]);

  const auth = getAuth();

  if (!auth.currentUser) {
    throw new Error("You must be signed in to place an order.");
  }

  try {
    await auth.currentUser.getIdToken(true);
  } catch (err) {
    console.error("Token refresh failed:", err);
  }

  const placeServiceOrder = httpsCallable(
    getFunctions(auth.app, "us-central1"),
    "placeServiceOrder"
  );

  try {
    const result = await placeServiceOrder({
      category,
      packageId: details.packageId,
      link,
      details: {
        appName: details.appName || "",
        appPlatform: details.appPlatform || "",
        notes: details.notes || "",
      },
    });

    return result.data.orderId;
  } catch (err) {
    const message = String(err?.message || "Unknown error");

    if (message.includes("INSUFFICIENT_FUNDS")) {
      throw new Error("INSUFFICIENT_FUNDS");
    }

    if (typeof err?.code === "string" && err.code.startsWith("functions/")) {
      const detailText = err?.details ? ` (${JSON.stringify(err.details)})` : "";
      const explained = new Error(`${message}${detailText}`);
      explained.code = `${err.code}: ${message}`;
      throw explained;
    }

    throw err;
  }
}