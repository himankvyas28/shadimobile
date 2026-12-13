import Ionicons from "@expo/vector-icons/Ionicons";
import { errorMessage } from "@samaj/shared";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { PushPrompt } from "../../components/PushPrompt.tsx";
import { colors, ErrorText, Screen, styles } from "../../components/ui.tsx";
import { isAdminRole, useMe } from "../../me.tsx";
import { api } from "../../session.ts";

const STATUS = { draft: "अधूरी", active: "चालू", hidden: "छिपी हुई (एडमिन)", closed: "रिश्ता तय" } as const;

function Item({
  icon,
  title,
  note,
  badge,
  danger,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  note?: string;
  badge?: number;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 14 },
        pressed && { backgroundColor: colors.soft },
      ]}
    >
      <Ionicons name={icon} size={22} color={danger ? colors.error : colors.maroon} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.label, danger && { color: colors.error }]}>{title}</Text>
        {note ? <Text style={styles.muted}>{note}</Text> : null}
      </View>
      {badge ? (
        <Text style={{ backgroundColor: colors.maroon, color: "#fff", borderRadius: 10, paddingHorizontal: 7, overflow: "hidden" }}>
          {badge}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const Group = ({ children }: { children: React.ReactNode }) => (
  <View style={[styles.card, { padding: 0, gap: 0, overflow: "hidden" }]}>{children}</View>
);

export default function Me() {
  const { account, own, unread, reload, signOut } = useMe();
  const [error, setError] = useState("");

  const change = async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
      await reload();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const confirmDelete = () =>
    Alert.alert(
      "खाता हमेशा के लिए मिटाएँ?",
      "आपकी प्रोफ़ाइल, फ़ोटो, रिक्वेस्ट और चैट सब मिट जाएँगे। ये वापस नहीं आएगा।",
      [
        { text: "नहीं", style: "cancel" },
        {
          text: "हाँ, मिटाएँ",
          style: "destructive",
          onPress: async () => {
            try {
              await api.deleteMe();
              await signOut();
            } catch (caught) {
              setError(errorMessage(caught));
            }
          },
        },
      ],
    );

  return (
    <Screen inTabs>
      <View style={[styles.card, { gap: 4 }]}>
        <Text style={styles.title}>{account?.name}</Text>
        <Text style={styles.muted}>
          {account?.email ?? account?.mobile}
          {account?.role === "super_admin" ? " · सुपर एडमिन" : account?.role === "admin" ? " · एडमिन" : ""}
        </Text>
      </View>
      <ErrorText>{error}</ErrorText>

      <Text style={styles.subtitle}>प्रोफ़ाइल</Text>
      <Group>
        {own ? (
          <>
            <Item
              icon="create-outline"
              title={`${own.firstName} · ${own.memberCode}`}
              note={`${own.gender === "male" ? "लड़का" : "लड़की"} · ${STATUS[own.status]} · जानकारी और फ़ोटो बदलें`}
              onPress={() => router.push(`/profile/${own.id}/candidate`)}
            />
            {own.status === "active" && (
              <Item
                icon="ribbon-outline"
                title="रिश्ता तय हो गया"
                note="प्रोफ़ाइल खोज से हट जाएगी"
                onPress={() =>
                  Alert.alert("रिश्ता तय हो गया?", "बधाई! प्रोफ़ाइल खोज से हट जाएगी, बाद में फिर चालू कर सकते हैं।", [
                    { text: "नहीं" },
                    { text: "हाँ", onPress: () => change(() => api.closeProfile(own.id)) },
                  ])
                }
              />
            )}
            {own.status === "closed" && (
              <Item icon="refresh-outline" title="प्रोफ़ाइल फिर चालू करें" onPress={() => change(() => api.reopenProfile(own.id))} />
            )}
          </>
        ) : (
          <Item icon="add-circle-outline" title="प्रोफ़ाइल बनाएँ" note="रिश्ते देखने के लिए ज़रूरी" onPress={() => router.navigate("/")} />
        )}
      </Group>

      <Group>
        <Item icon="star-outline" title="पसंद और Block" onPress={() => router.push("/saved")} />
        <Item icon="notifications-outline" title="सूचनाएँ" badge={unread} onPress={() => router.push("/notifications")} />
        {isAdminRole(account) && (
          <Item
            icon="shield-checkmark-outline"
            title={account?.role === "super_admin" ? "सुपर एडमिन पैनल" : "एडमिन पैनल"}
            note="शिकायतें, सदस्य, परिवार की ओर से प्रोफ़ाइल"
            onPress={() => router.push("/admin")}
          />
        )}
      </Group>

      <Text style={styles.muted}>
        दूसरे उम्मीदवार (जैसे भाई-बहन) की प्रोफ़ाइल के लिए उनके अपने मोबाइल नंबर से अंदर आएँ। एक नंबर से एक ही प्रोफ़ाइल।
      </Text>

      <PushPrompt />

      <Group>
        <Item icon="log-out-outline" title="बाहर निकलें" onPress={() => void signOut()} />
        {!isAdminRole(account) && (
          <Item icon="trash-outline" title="खाता हमेशा के लिए मिटाएँ" danger onPress={confirmDelete} />
        )}
      </Group>
    </Screen>
  );
}
