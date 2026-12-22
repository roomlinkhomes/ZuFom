import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  sendEmailVerification,
  verifyBeforeUpdateEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";

import {
  doc,
  serverTimestamp,
  setDoc,
  getDoc,
} from "firebase/firestore";

import { auth, db } from "../firebase";

export async function registerUser({
  fullName,
  email,
  password,
  phone = "",
  accountType = "individual",
  companyName = "",
  workEmail = "",
}) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  const user = credential.user;

  await updateProfile(user, {
    displayName: fullName,
  });

  await setDoc(doc(db, "users", user.uid), {
    fullName,
    email: user.email,
    phone,
    accountType,
    companyName,
    workEmail,
    country: "Nigeria",
    isAdmin: false,
    createdAt: serverTimestamp(),
  });

  return user;
}

export async function loginUser({ email, password }) {
  const credential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return credential.user;
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();

  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  // Check if user already exists in Firestore
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    // First time Google sign-in → create the user document
    await setDoc(userRef, {
      fullName: user.displayName || "",
      email: user.email,
      phone: "",
      accountType: "individual",
      companyName: "",
      workEmail: "",
      country: "Nigeria",
      isAdmin: false,
      createdAt: serverTimestamp(),
    });
  }

  return user;
}

export async function sendVerificationEmail() {
  const user = auth.currentUser;

  if (user && !user.emailVerified) {
    // After clicking the link in the email, Firebase's confirmation page
    // sends the user to this URL, already signed in on the same browser.
    await sendEmailVerification(user, {
      url: `${window.location.origin}/dashboard`,
    });
  }
}

export async function requestEmailChange({ newEmail, currentPassword }) {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("You must be signed in to change your email.");
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);

  // Sends a verification link to the new email and redirects back to /profile once clicked.
  await verifyBeforeUpdateEmail(user, String(newEmail || "").trim().toLowerCase(), {
    url: `${window.location.origin}/profile`,
  });
}

export async function logoutUser() {
  await signOut(auth);
}