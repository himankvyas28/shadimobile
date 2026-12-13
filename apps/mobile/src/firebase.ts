// Google और Email-Password लॉगिन (Firebase)। Firebase सिर्फ़ पहचान पक्की करता है;
// उसके बाद हमारा server अपना token देता है, और Firebase से तुरंत बाहर निकल जाते हैं।
import Constants, { ExecutionEnvironment } from "expo-constants";
import { type FirebaseApp, initializeApp } from "firebase/app";
import { TurboModuleRegistry } from "react-native";
import {
  type Auth,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  inMemoryPersistence,
  initializeAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
/** Firebase console → Authentication → Google → "Web client ID" */
const googleWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

/** apps/mobile/.env में Firebase के मान डले हैं या नहीं */
export const firebaseReady = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

/** Expo Go में Google लॉगिन नहीं चलता (उसके लिए अपना APK चाहिए); Email-Password चलता है */
export const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
/**
 * Google लॉगिन का native हिस्सा इस ऐप में है या नहीं। Expo Go (और पुराना APK) में नहीं होता;
 * तब package को छूते ही ऐप लाल error देकर रुक जाता है, इसलिए पहले पूछ लेते हैं।
 */
const googleNativeReady = !inExpoGo && TurboModuleRegistry.get("RNGoogleSignin") != null;
export const googleReady = firebaseReady && Boolean(googleWebClientId) && googleNativeReady;

let app: FirebaseApp | undefined;
let instance: Auth | undefined;

function auth(): Auth {
  app ??= initializeApp(config);
  // Firebase का अपना लॉगिन फ़ोन में नहीं रखते; हमारा token ही काफ़ी है
  instance ??= initializeAuth(app, { persistence: inMemoryPersistence });
  instance.languageCode = "hi";
  return instance;
}

export const firebaseCode = (error: unknown) => (error as { code?: string } | null)?.code;

export async function signInWithGoogle(): Promise<User> {
  // native module: Expo Go में होता ही नहीं, इसलिए यहीं load करते हैं
  if (!googleNativeReady) throw Object.assign(new Error("no google"), { code: "auth/operation-not-supported-in-this-environment" });
  // require यहीं, ताकि Expo Go में ये package कभी load न हो
  const { GoogleSignin, isSuccessResponse } =
    require("@react-native-google-signin/google-signin") as typeof import("@react-native-google-signin/google-signin");
  GoogleSignin.configure({ webClientId: googleWebClientId });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  await GoogleSignin.signOut().catch(() => {});
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response) || !response.data.idToken) {
    throw Object.assign(new Error("cancelled"), { code: "auth/user-cancelled" });
  }
  const credential = GoogleAuthProvider.credential(response.data.idToken);
  return (await signInWithCredential(auth(), credential)).user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  return (await signInWithEmailAndPassword(auth(), email.trim(), password)).user;
}

/** नया खाता: email पक्का करने का link भी उसी समय जाता है */
export async function createEmailAccount(email: string, password: string): Promise<User> {
  const { user } = await createUserWithEmailAndPassword(auth(), email.trim(), password);
  await sendEmailVerification(user);
  return user;
}

export const resendVerification = (user: User) => sendEmailVerification(user);

/** link दबाने के बाद: नई जानकारी लेकर देखो कि email पक्का हुआ या नहीं */
export async function refreshVerified(user: User): Promise<boolean> {
  await user.reload();
  return user.emailVerified;
}

export const sendPasswordReset = (email: string) => sendPasswordResetEmail(auth(), email.trim());

export const idTokenOf = (user: User) => user.getIdToken(true);

export async function firebaseSignOut(): Promise<void> {
  if (instance) await signOut(instance);
}
