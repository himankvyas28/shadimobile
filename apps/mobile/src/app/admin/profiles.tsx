import { type AdminProfile, errorMessage } from "@samaj/shared";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, TextInput } from "react-native";
import { AdminOnly, AdminProfileRow, STATUS_TEXT } from "../../components/admin.tsx";
import { Button, ErrorText, Row, Screen, styles } from "../../components/ui.tsx";
import { api } from "../../session.ts";

function MemberList() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [items, setItems] = useState<AdminProfile[]>([]);
  const [total, setTotal] = useState<number>();
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  const load = useCallback(
    async (target: number, search = q, filter = status) => {
      setError("");
      try {
        const result = await api.admin.profiles({ q: search.trim() || undefined, status: filter || undefined, page: target });
        setItems((current) => (target === 1 ? result.items : [...current, ...result.items]));
        setTotal(result.total);
        setPage(target);
      } catch (caught) {
        setError(errorMessage(caught));
      }
    },
    [q, status],
  );

  useFocusEffect(
    useCallback(() => {
      void load(1);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  return (
    <Screen>
      <TextInput
        placeholder="नाम, सदस्य नंबर या मोबाइल"
        value={q}
        onChangeText={setQ}
        onSubmitEditing={() => load(1)}
        style={styles.input}
      />
      <Row>
        {["", "active", "draft", "hidden", "closed"].map((value) => (
          <Pressable
            key={value || "all"}
            onPress={() => {
              setStatus(value);
              void load(1, q, value);
            }}
            style={[styles.chip, status === value && styles.chipOn]}
          >
            <Text style={[styles.chipText, status === value && styles.chipTextOn]}>{value ? STATUS_TEXT[value] : "सब"}</Text>
          </Pressable>
        ))}
      </Row>
      <Button title="खोजें" primary onPress={() => load(1)} />
      <ErrorText>{error}</ErrorText>
      {total !== undefined && <Text style={styles.muted}>{total} प्रोफ़ाइल</Text>}
      {items.map((profile) => (
        <AdminProfileRow key={profile.id} profile={profile} />
      ))}
      {total !== undefined && items.length < total && <Button title="और दिखाएँ" onPress={() => load(page + 1)} />}
    </Screen>
  );
}

export default function AdminProfiles() {
  return (
    <AdminOnly>
      <MemberList />
    </AdminOnly>
  );
}
