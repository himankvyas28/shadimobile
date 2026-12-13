// फ़ोन पर push सूचना (Firebase Cloud Messaging)। Expo Go में नहीं चलती, सिर्फ़ असली APK में।
import { type PushLink } from "@samaj/shared";
import Constants, { ExecutionEnvironment } from "expo-constants";
import type { Href } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { api } from "./session.ts";

const TOKEN_KEY = "samaj.pushToken";
const inExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export type PushState = "unsupported" | "off" | "on" | "blocked";

/** Expo Go में expo-notifications load ही नहीं करते (वहाँ push नहीं चलती) */
const notifications = () => import("expo-notifications");

export const pushSupported = () => !inExpoGo && Platform.OS === "android";

async function setup() {
  const Notifications = await notifications();
  // ऐप खुला हो तब भी सूचना ऊपर दिखे
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  await Notifications.setNotificationChannelAsync("default", {
    name: "रिक्वेस्ट और संदेश",
    importance: Notifications.AndroidImportance.HIGH,
    lightColor: "#A8204E",
  });
  return Notifications;
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const Notifications = await notifications();
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === "granted") return (await SecureStore.getItemAsync(TOKEN_KEY)) ? "on" : "off";
  return canAskAgain ? "off" : "blocked";
}

async function register(ask: boolean): Promise<PushState> {
  if (!pushSupported() || !(await api.pushConfig()).enabled) return "unsupported";
  const Notifications = await setup();
  let { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status !== "granted" && ask && canAskAgain) {
    ({ status, canAskAgain } = await Notifications.requestPermissionsAsync());
  }
  if (status !== "granted") return canAskAgain ? "off" : "blocked";
  const { data } = await Notifications.getDevicePushTokenAsync();
  const token = String(data);
  await api.registerDevice(token, "android");
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  return "on";
}

/** "सूचनाएँ चालू करें" बटन */
export const enablePush = () => register(true);

/** लॉगिन के बाद: अनुमति पहले से हो तो चुपचाप token जोड़ो/ताज़ा करो */
export async function refreshPush(): Promise<void> {
  await register(false).catch(() => {});
}

/** बाहर निकलते समय: इस फ़ोन पर इस खाते की सूचनाएँ बंद */
export async function disablePush(): Promise<void> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  if (token) await api.unregisterDevice(token).catch(() => {});
}

/** सूचना के साथ आया link → ऐप की स्क्रीन */
export function pushRoute(link: Partial<PushLink>): Href {
  switch (link.screen) {
    case "requests":
      return "/requests";
    case "chat":
      return link.id ? `/chat/${link.id}` : "/chats";
    case "profile":
      return link.id ? `/p/${link.id}` : "/";
    case "notifications":
      return "/notifications";
    case "admin_reports":
      return "/admin";
    default:
      return "/";
  }
}

/** सूचना दबाने पर (ऐप बंद था तब भी) सही स्क्रीन खोलो */
export function onPushOpen(open: (route: Href) => void): () => void {
  if (!pushSupported()) return () => {};
  let cancelled = false;
  let remove = () => {};
  void notifications().then((Notifications) => {
    if (cancelled) return;
    const handle = (response: import("expo-notifications").NotificationResponse | null) => {
      if (!response) return;
      const request = response.notification.request;
      const remote = (request.trigger as { remoteMessage?: { data?: Record<string, string> } } | null)?.remoteMessage;
      const data = { ...(remote?.data ?? {}), ...(request.content.data ?? {}) } as Partial<PushLink>;
      open(pushRoute(data));
    };
    void Notifications.getLastNotificationResponseAsync().then(handle);
    const subscription = Notifications.addNotificationResponseReceivedListener(handle);
    remove = () => subscription.remove();
  });
  return () => {
    cancelled = true;
    remove();
  };
}
