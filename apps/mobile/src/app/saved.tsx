import { errorMessage, type MemberCard } from "@samaj/shared";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { CardAction, MemberCardView, NeedsProfile } from "../components/member.tsx";
import { Button, ErrorText, Row, Screen, styles } from "../components/ui.tsx";
import { useMe } from "../me.tsx";
import { api } from "../session.ts";

function SavedList() {
  const { active } = useMe();
  const [items, setItems] = useState<MemberCard[]>();
  const [blocked, setBlocked] = useState<{ id: string; memberCode: string; firstName: string }[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!active) return;
    try {
      const [saved, blocks] = await Promise.all([api.shortlist(active.id), api.blocks(active.id)]);
      setItems(saved.items);
      setBlocked(blocks.items);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [active]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen>
      <ErrorText>{error}</ErrorText>
      {items?.length === 0 && <Text style={styles.muted}>प्रोफ़ाइल पर "☆ पसंद में रखें" दबाएँ, वो यहाँ दिखेंगी।</Text>}
      {items?.map((card) => (
        <MemberCardView key={card.id} card={{ ...card, shortlisted: true }} footer={<CardAction card={card} />} />
      ))}
      {blocked.length > 0 && active && (
        <View style={styles.card}>
          <Text style={styles.label}>Block की हुई</Text>
          {blocked.map((item) => (
            <Row key={item.id}>
              <Text style={styles.text}>
                {item.firstName} ({item.memberCode})
              </Text>
              <Button
                title="Block हटाएँ"
                onPress={async () => {
                  await api.unblock(active.id, item.id);
                  await load();
                }}
              />
            </Row>
          ))}
        </View>
      )}
    </Screen>
  );
}

export default function Saved() {
  return (
    <NeedsProfile>
      <SavedList />
    </NeedsProfile>
  );
}
