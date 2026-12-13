import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { ActivityIndicator, type ColorValue, View } from "react-native";


import { SignIn } from "../../components/SignIn.tsx";
import { colors, useBottomSpace } from "../../components/ui.tsx";
import { useMe } from "../../me.tsx";

type IconName = ComponentProps<typeof Ionicons>["name"];

const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) => (
    <Ionicons name={focused ? on : off} color={color as string} size={size} />
  );

/** अंदर न हों तो सीधे लॉगिन; अंदर हों तो नीचे चार tab */
export default function TabsLayout() {
  const { account, unread, chatUnread, requestCount } = useMe();
  const bottom = useBottomSpace();

  if (account === undefined) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream }}>
        <ActivityIndicator color={colors.maroon} size="large" />
      </View>
    );
  }
  if (!account) return <SignIn />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.maroonDark },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "800" },
        tabBarActiveTintColor: colors.maroon,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopColor: colors.line,
          height: 62 + bottom,
          paddingTop: 6,
          paddingBottom: bottom + 6,
          elevation: 12,
          shadowColor: colors.maroonDark,
          shadowOpacity: 0.1,
          shadowRadius: 10,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "700" },
        tabBarBadgeStyle: { backgroundColor: colors.saffron, color: "#fff", fontWeight: "700" },
        sceneStyle: { backgroundColor: colors.cream },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "रिश्ते", headerTitle: "16 खेड़ा रिश्ते", tabBarIcon: icon("heart", "heart-outline") }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: "रिक्वेस्ट",
          tabBarIcon: icon("mail", "mail-outline"),
          tabBarBadge: requestCount > 0 ? requestCount : undefined,
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: "चैट",
          tabBarIcon: icon("chatbubbles", "chatbubbles-outline"),
          tabBarBadge: chatUnread > 0 ? chatUnread : undefined,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: "मेरा खाता",
          tabBarIcon: icon("person-circle", "person-circle-outline"),
          tabBarBadge: unread > 0 ? unread : undefined,
        }}
      />
    </Tabs>
  );
}
