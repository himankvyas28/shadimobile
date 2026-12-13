import { errorMessage, type RequestEntry } from "@samaj/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text } from "react-native";
import { MemberCardView, NeedsProfile } from "../../components/member.tsx";
import { Button, ErrorText, Row, Screen, styles } from "../../components/ui.tsx";
import { useMe } from "../../me.tsx";
import { api } from "../../session.ts";

type Lists = { received: RequestEntry[]; sent: RequestEntry[]; connected: RequestEntry[] };

function RequestLists() {
  const { active, setRequestCount } = useMe();
  const [lists, setLists] = useState<Lists>();
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!active) return;
    try {
      const result = await api.requests(active.id);
      setLists(result);
      setRequestCount(result.received.length);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [active, setRequestCount]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const respond = async (entry: RequestEntry, action: "accept" | "decline" | "withdraw") => {
    setError("");
    try {
      await api.respond(entry.id, action);
      await load();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  if (!lists) {
    return (
      <Screen inTabs>
        <Text style={styles.text}>{error || "रुकिए…"}</Text>
      </Screen>
    );
  }
  return (
    <Screen inTabs>
      <ErrorText>{error}</ErrorText>
      <Text style={styles.subtitle}>आई हुई ({lists.received.length})</Text>
      {lists.received.length === 0 && <Text style={styles.muted}>अभी कोई नई रिक्वेस्ट नहीं।</Text>}
      {lists.received.map((entry) => (
        <MemberCardView
          key={entry.id}
          card={entry.profile}
          footer={
            <Row>
              <Button title="स्वीकार" primary onPress={() => respond(entry, "accept")} />
              <Button title="मना" onPress={() => respond(entry, "decline")} />
            </Row>
          }
        />
      ))}

      <Text style={styles.subtitle}>जुड़े हुए ({lists.connected.length})</Text>
      {lists.connected.length === 0 && <Text style={styles.muted}>रिक्वेस्ट स्वीकार होने पर यहाँ दिखेंगे। फिर पता, मोबाइल दिखेगा और चैट कर सकेंगे।</Text>}
      {lists.connected.map((entry) => (
        <MemberCardView
          key={entry.id}
          card={entry.profile}
          footer={<Button title="💬 चैट करें" primary onPress={() => router.push(`/chat/${entry.id}`)} />}
        />
      ))}

      <Text style={styles.subtitle}>भेजी हुई ({lists.sent.length})</Text>
      <Text style={styles.muted}>रोज़ 5 रिक्वेस्ट भेज सकते हैं; जवाब न आए तो 30 दिन में अपने-आप ख़त्म।</Text>
      {lists.sent.map((entry) => (
        <MemberCardView
          key={entry.id}
          card={entry.profile}
          footer={
            entry.status === "pending" ? (
              <Button title="वापस लें" onPress={() => respond(entry, "withdraw")} />
            ) : (
              <Text style={styles.muted}>मना किया</Text>
            )
          }
        />
      ))}
    </Screen>
  );
}

export default function Requests() {
  return (
    <NeedsProfile>
      <RequestLists />
    </NeedsProfile>
  );
}
