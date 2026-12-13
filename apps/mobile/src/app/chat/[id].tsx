import {
  type ChatMessage,
  errorMessage,
  type MemberCard,
  MESSAGE_MAX_LENGTH,
  REPORT_REASON_LABELS,
  type ReportReason,
} from "@samaj/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { type ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { NeedsProfile, timeText } from "../../components/member.tsx";
import { colors, styles, useBottomSpace } from "../../components/ui.tsx";
import { useMe } from "../../me.tsx";
import { api } from "../../session.ts";

function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { active } = useMe();
  const [profile, setProfile] = useState<MemberCard>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [closed, setClosed] = useState(false);
  const [sending, setSending] = useState(false);
  const bottom = useBottomSpace();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const load = useCallback(async () => {
    if (!active) return;
    try {
      const result = await api.messages(id, active.id);
      setProfile(result.profile);
      setMessages(result.messages);
    } catch (caught) {
      setError(errorMessage(caught));
      setClosed(true);
    }
  }, [id, active]);

  // खुली चैट हर 5 सेकंड में नए संदेश देखती है
  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const send = async () => {
    if (!active || !text.trim()) return;
    setSending(true);
    setError("");
    try {
      const message = await api.sendMessage(id, active.id, text);
      setMessages((current) => [...current, message]);
      setText("");
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSending(false);
    }
  };

  const report = (message: ChatMessage) => {
    if (message.mine || !active) return;
    Alert.alert("इस संदेश की Report करें?", "एडमिन ये संदेश देखकर फ़ैसला करेंगे। सामने वाले को आपका नाम नहीं बताया जाता।", [
      ...(Object.entries(REPORT_REASON_LABELS) as [ReportReason, string][])
        .filter(([reason]) => reason !== "not_community")
        .map(([reason, label]) => ({
          text: label,
          onPress: async () => {
            try {
              await api.reportMessage(message.id, { as: active.id, reason });
              Alert.alert("Report भेज दी", "धन्यवाद। ज़रूरत लगे तो प्रोफ़ाइल पर जाकर Block भी कर सकते हैं।");
            } catch (caught) {
              Alert.alert("Report नहीं गई", errorMessage(caught));
            }
          },
        })),
      { text: "रहने दें", style: "cancel" },
    ]);
  };

  return (
    <View style={[styles.screen, { paddingBottom: bottom }]}>
      <Stack.Screen
        options={{
          title: profile ? `${profile.firstName} · ${profile.memberCode}` : "चैट",
          headerRight: () =>
            profile ? (
              <Pressable onPress={() => router.push(`/p/${profile.id}`)} accessibilityRole="button">
                <Text style={{ color: "#fff", fontWeight: "700" }}>प्रोफ़ाइल</Text>
              </Pressable>
            ) : null,
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: 14, gap: 8 }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        >
          <Text style={[styles.testNote, { textAlign: "left" }]}>
            🔒 बात सम्मान से करें। कोई पैसे, OTP या बैंक जानकारी माँगे तो कभी न दें; संदेश को दबाकर रखें और Report करें।
          </Text>
          {messages.length === 0 && !closed && (
            <Text style={[styles.muted, { textAlign: "center", marginTop: 20 }]}>नमस्ते लिखकर बात शुरू करें 🙏</Text>
          )}
          {messages.map((message) => (
            <Pressable
              key={message.id}
              onLongPress={() => report(message)}
              style={{
                alignSelf: message.mine ? "flex-end" : "flex-start",
                maxWidth: "82%",
                backgroundColor: message.mine ? colors.maroon : "#fff",
                borderColor: colors.line,
                borderWidth: message.mine ? 0 : 1,
                borderRadius: 14,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            >
              <Text style={{ color: message.mine ? "#fff" : colors.ink, fontSize: 16, lineHeight: 22 }}>{message.text}</Text>
              <Text style={{ color: message.mine ? "rgba(255,255,255,0.78)" : colors.muted, fontSize: 11, alignSelf: "flex-end" }}>
                {timeText(message.createdAt)}
                {message.mine ? (message.read ? " ✓✓" : " ✓") : ""}
              </Text>
            </Pressable>
          ))}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
        {closed ? (
          <Text style={[styles.muted, { padding: 14, textAlign: "center" }]}>ये चैट अब बंद है।</Text>
        ) : (
          <View style={{ flexDirection: "row", gap: 8, padding: 10, borderTopWidth: 1, borderColor: colors.line, backgroundColor: "#fff" }}>
            <TextInput
              accessibilityLabel="संदेश"
              placeholder="संदेश लिखें…"
              value={text}
              onChangeText={setText}
              multiline
              maxLength={MESSAGE_MAX_LENGTH}
              style={[styles.input, { flex: 1, maxHeight: 120, paddingVertical: 10 }]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="भेजें"
              disabled={sending || !text.trim()}
              onPress={send}
              style={{
                backgroundColor: colors.maroon,
                borderRadius: 24,
                paddingHorizontal: 18,
                justifyContent: "center",
                opacity: sending || !text.trim() ? 0.5 : 1,
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>भेजें</Text>
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

export default function ChatScreen() {
  return (
    <NeedsProfile>
      <Conversation />
    </NeedsProfile>
  );
}
