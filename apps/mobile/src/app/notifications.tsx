import { errorMessage, type NotificationItem } from "@samaj/shared";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { NOTIFICATION_TEXT } from "../components/member.tsx";
import { colors, ErrorText, Screen, styles } from "../components/ui.tsx";
import { isAdminRole, useMe } from "../me.tsx";
import { api } from "../session.ts";

const when = (value: string) =>
  new Date(value).toLocaleString("hi-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function Notifications() {
  const { account, setUnread } = useMe();
  const [items, setItems] = useState<NotificationItem[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    api.notifications().then(
      async (result) => {
        setItems(result.items);
        await api.markNotificationsRead();
        setUnread(0);
      },
      (caught) => setError(errorMessage(caught)),
    );
  }, [setUnread]);

  return (
    <Screen>
      <ErrorText>{error}</ErrorText>
      {items?.length === 0 && <Text style={styles.muted}>अभी कोई सूचना नहीं।</Text>}
      {items?.map((item) => {
        const profileId = typeof item.data.profileId === "string" ? item.data.profileId : undefined;
        const open = item.type.startsWith("request") && profileId
          ? () => router.push(`/p/${profileId}`)
          : item.type.startsWith("report") && isAdminRole(account)
            ? () => router.push("/admin")
            : undefined;
        return (
          <Pressable key={item.id} disabled={!open} onPress={open} style={styles.card}>
            <View>
              <Text style={[styles.text, !item.read && { fontWeight: "700" }]}>
                {NOTIFICATION_TEXT[item.type]?.(item.data) ?? item.type}
              </Text>
              <Text style={styles.muted}>{when(item.createdAt)}</Text>
              {open && <Text style={{ color: colors.maroon }}>खोलें →</Text>}
            </View>
          </Pressable>
        );
      })}
    </Screen>
  );
}
