import { type ChatItem, errorMessage } from "@samaj/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { NeedsProfile, timeText } from "../../components/member.tsx";
import { PrivateImage } from "../../components/Photos.tsx";
import { colors, ErrorText, Screen, styles } from "../../components/ui.tsx";
import { useMe } from "../../me.tsx";
import { api } from "../../session.ts";

function ChatList() {
  const { active, setChatUnread } = useMe();
  const [items, setItems] = useState<ChatItem[]>();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!active) return;
    try {
      const result = await api.chats(active.id);
      setItems(result.items);
      setChatUnread(result.items.reduce((sum, item) => sum + item.unread, 0));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [active, setChatUnread]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => void load(), 15_000);
      return () => clearInterval(timer);
    }, [load]),
  );

  return (
    <Screen inTabs>
      <ErrorText>{error}</ErrorText>
      {items?.length === 0 && (
        <View style={[styles.card, { gap: 8 }]}>
          <Text style={styles.label}>अभी कोई चैट नहीं</Text>
          <Text style={styles.text}>
            चैट तब खुलती है जब रिक्वेस्ट स्वीकार हो जाए: आप किसी की स्वीकार करें, या कोई आपकी।
          </Text>
        </View>
      )}
      {items?.map((item) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          onPress={() => router.push(`/chat/${item.id}`)}
          style={({ pressed }) => [styles.card, { flexDirection: "row", gap: 12, alignItems: "center" }, pressed && { opacity: 0.7 }]}
        >
          <View style={{ width: 56 }}>
            {item.profile.primaryPhotoId && active ? (
              <PrivateImage
                url={api.photoUrl(item.profile.primaryPhotoId, active.id)}
                label={item.profile.firstName}
                style={{ width: 56, height: 56, aspectRatio: 1, borderRadius: 28 }}
              />
            ) : null}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.label, { color: colors.maroon }]}>
              {item.profile.firstName} <Text style={styles.muted}>{item.profile.memberCode}</Text>
            </Text>
            <Text numberOfLines={1} style={[styles.muted, item.unread > 0 && { color: colors.ink, fontWeight: "700" }]}>
              {item.lastMessage ? `${item.lastMessage.mine ? "आप: " : ""}${item.lastMessage.text}` : "बात शुरू करें 👋"}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            {item.lastMessage && <Text style={styles.muted}>{timeText(item.lastMessage.createdAt)}</Text>}
            {item.unread > 0 && (
              <Text style={{ backgroundColor: colors.maroon, color: "#fff", borderRadius: 10, paddingHorizontal: 7, fontSize: 12, overflow: "hidden" }}>
                {item.unread}
              </Text>
            )}
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}

export default function Chats() {
  return (
    <NeedsProfile>
      <ChatList />
    </NeedsProfile>
  );
}
