import { createApi, toApiUrl } from "@samaj/shared";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";

// OTP लॉगिन के बाद मिला token, फ़ोन के सुरक्षित भंडार (Keystore / Keychain) में
const KEY = "samaj.token";
const SERVER_KEY = "samaj.server";

/** अपने test के लिए बनी APK (eas.json का "preview"): इसमें server का पता ऐप के अंदर से बदल सकते हैं */
export const isTestBuild = process.env.EXPO_PUBLIC_TEST_BUILD === "1";
let serverOverride: string | null = null;
let current: string | null = null;

export const session = {
  get: () => current,
  load: async () => {
    current = await SecureStore.getItemAsync(KEY);
    if (isTestBuild) serverOverride = await SecureStore.getItemAsync(SERVER_KEY);
    // पुराने test वाले तरीक़े का id
    await SecureStore.deleteItemAsync("samaj.accountId").catch(() => {});
  },
  set: async (token: string) => {
    current = token;
    await SecureStore.setItemAsync(KEY, token);
  },
  clear: async () => {
    current = null;
    await SecureStore.deleteItemAsync(KEY);
  },
};

// Expo Go में जिस कंप्यूटर से ऐप आया, API भी उसी पर मानी जाती है
const devHost = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";

const builtInUrl = process.env.EXPO_PUBLIC_API_URL ?? `http://${devHost}:4000/api/v1`;
const serverUrl = () => serverOverride ?? builtInUrl;

/** सिर्फ़ test APK: कंप्यूटर का पता बदल जाए तो दोबारा APK न बनानी पड़े */
export const server = {
  url: serverUrl,
  /** ग़लत पता हो तो false */
  set: async (input: string) => {
    const url = toApiUrl(input);
    if (!isTestBuild || !url) return false;
    // पुराने server का token नए पते पर न जाए
    await session.clear();
    serverOverride = url;
    await SecureStore.setItemAsync(SERVER_KEY, url);
    return true;
  },
};

export const api = createApi({ baseUrl: serverUrl, getToken: session.get });
