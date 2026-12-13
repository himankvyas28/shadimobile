import { router, Stack } from "expo-router";
import { usePreventScreenCapture } from "expo-screen-capture";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { colors } from "../components/ui.tsx";
import { MeProvider } from "../me.tsx";
import { onPushOpen } from "../push.ts";
import { session } from "../session.ts";

export default function Layout() {
  // पूरे ऐप में screenshot और screen recording बंद (Android पर काली स्क्रीन आती है)
  usePreventScreenCapture();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    session.load().finally(() => setReady(true));
  }, []);

  // push सूचना दबाने पर सही स्क्रीन (लॉगिन के बाद)
  useEffect(() => {
    if (!ready || !session.get()) return;
    return onPushOpen((route) => router.push(route));
  }, [ready]);

  if (!ready) return null;
  return (
    <MeProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.maroonDark },
          headerTintColor: "#fff",
          contentStyle: { backgroundColor: colors.cream },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "वापस" }} />
        <Stack.Screen name="profile/[id]/[step]" options={{ title: "रजिस्ट्रेशन" }} />
        <Stack.Screen name="p/[id]" options={{ title: "प्रोफ़ाइल" }} />
        <Stack.Screen name="chat/[id]" options={{ title: "चैट" }} />
        <Stack.Screen name="saved" options={{ title: "पसंद और Block" }} />
        <Stack.Screen name="notifications" options={{ title: "सूचनाएँ" }} />
        <Stack.Screen name="admin/index" options={{ title: "एडमिन पैनल" }} />
        <Stack.Screen name="admin/profiles" options={{ title: "सदस्य" }} />
        <Stack.Screen name="admin/profile/[id]" options={{ title: "सदस्य की प्रोफ़ाइल" }} />
        <Stack.Screen name="admin/new" options={{ title: "परिवार की ओर से" }} />
      </Stack>
    </MeProvider>
  );
}
