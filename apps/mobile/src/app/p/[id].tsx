import {
  ALL_FIELDS,
  errorMessage,
  type MemberView,
  REPORT_REASON_LABELS,
  type ReportReason,
  toValues,
} from "@samaj/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { manglikLabel, maritalLabel, NeedsProfile, STATE_LABELS, summary } from "../../components/member.tsx";
import { PrivateImage } from "../../components/Photos.tsx";
import { Button, colors, ErrorText, Row, Screen, styles } from "../../components/ui.tsx";
import { useMe } from "../../me.tsx";
import { api } from "../../session.ts";

const CARD_KEYS = new Set([
  "gender", "firstName", "dob", "heightCm", "maritalStatus", "manglik", "education", "occupation",
  "city", "nativePlace", "gotra", "rashi", "nakshatra", "about",
]);

function Line({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <Text style={styles.text}>
      <Text style={styles.muted}>{label}: </Text>
      {value}
    </Text>
  );
}

function ReportBox({ profileId, onDone }: { profileId: string; onDone: (text: string) => void }) {
  const [reason, setReason] = useState<ReportReason>();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Report करें</Text>
      <Text style={styles.muted}>आपका नाम सामने वाले को नहीं बताया जाता। एडमिन जाँचकर फ़ैसला करेंगे।</Text>
      <Row>
        {Object.entries(REPORT_REASON_LABELS).map(([value, label]) => (
          <Pressable key={value} onPress={() => setReason(value as ReportReason)} style={[styles.chip, reason === value && styles.chipOn]}>
            <Text style={[styles.chipText, reason === value && styles.chipTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </Row>
      <TextInput placeholder="क्या हुआ (ज़रूरी नहीं)" multiline maxLength={500} value={note} onChangeText={setNote} style={[styles.input, { minHeight: 70 }]} />
      <ErrorText>{error}</ErrorText>
      <Button
        title="Report भेजें"
        primary
        disabled={!reason}
        onPress={async () => {
          try {
            await api.report({ profileId, reason: reason!, note: note.trim() || undefined });
            onDone("Report भेज दी। धन्यवाद।");
          } catch (caught) {
            setError(errorMessage(caught));
          }
        }}
      />
    </View>
  );
}

function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { active } = useMe();
  const [view, setView] = useState<MemberView>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState(false);

  const load = useCallback(async () => {
    if (!active) return;
    try {
      setView(await api.view(id, active.id));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [id, active]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!view || !active) {
    return (
      <Screen>
        <Text style={styles.text}>{error || "रुकिए…"}</Text>
      </Screen>
    );
  }

  const act = async (action: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(done);
      await load();
    } catch (caught) {
      setMessage(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const values = view.data ? toValues(view.data) : {};
  const privateFields = ALL_FIELDS.filter((field) => !CARD_KEYS.has(field.key) && values[field.key]);
  const display = (key: string) => {
    const field = ALL_FIELDS.find((item) => item.key === key)!;
    return field.options?.find((option) => option.value === values[key])?.label ?? values[key];
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: view.firstName }} />
      <Text style={styles.title}>
        {view.firstName} <Text style={styles.muted}>{view.memberCode}</Text>
      </Text>
      <Text style={styles.text}>{summary(view)}</Text>
      {view.state !== "none" && <Text style={{ color: colors.saffron, fontWeight: "700" }}>{STATE_LABELS[view.state]}</Text>}

      {view.photoIds.map((photoId) => (
        <PrivateImage key={photoId} url={api.photoUrl(photoId, active.id)} label={view.firstName} />
      ))}
      {view.tier === 1 && (
        <Text style={styles.muted}>बाक़ी फ़ोटो, पता, मोबाइल और परिवार की जानकारी रिक्वेस्ट स्वीकार होने पर दिखेगी।</Text>
      )}

      {view.sameGotra && (
        <Text style={styles.error}>ध्यान दें: इनका गोत्र ({view.gotra}) आपकी प्रोफ़ाइल के गोत्र जैसा है।</Text>
      )}
      <View style={styles.card}>
        <Line label="पढ़ाई" value={view.education} />
        <Line label="काम" value={view.occupation} />
        <Line label="मूल गाँव" value={view.nativePlace} />
        <Line label="गोत्र" value={view.gotra} />
        <Line label="वैवाहिक स्थिति" value={maritalLabel(view.maritalStatus)} />
        <Line label="मांगलिक" value={manglikLabel(view.manglik)} />
        <Line label="राशि" value={view.rashi} />
        <Line label="नक्षत्र" value={view.nakshatra} />
        {view.about ? <Text style={[styles.text, { marginTop: 6 }]}>{view.about}</Text> : null}
      </View>

      {message ? <Text style={[styles.text, { color: colors.maroon }]}>{message}</Text> : null}
      <Row>
        {(view.state === "none" || view.state === "declined_by_me") && (
          <Button title="रिक्वेस्ट भेजें" primary disabled={busy} onPress={() => act(() => api.sendRequest(active.id, view.id), "रिक्वेस्ट भेज दी।")} />
        )}
        {view.state === "received" && view.requestId && (
          <>
            <Button title="स्वीकार करें" primary disabled={busy} onPress={() => act(() => api.respond(view.requestId!, "accept"), "स्वीकार कर ली।")} />
            <Button title="मना करें" disabled={busy} onPress={() => act(() => api.respond(view.requestId!, "decline"), "मना कर दिया।")} />
          </>
        )}
        {view.state === "connected" && view.requestId && (
          <Button title="💬 चैट करें" primary onPress={() => router.push(`/chat/${view.requestId}`)} />
        )}
        {view.state === "sent" && view.requestId && (
          <Button title="रिक्वेस्ट वापस लें" disabled={busy} onPress={() => act(() => api.respond(view.requestId!, "withdraw"), "वापस ले ली।")} />
        )}
        <Button
          title={view.shortlisted ? "★ पसंद से हटाएँ" : "☆ पसंद में रखें"}
          disabled={busy}
          onPress={() =>
            view.shortlisted
              ? act(() => api.unsave(active.id, view.id), "पसंद से हटा दिया।")
              : act(() => api.save(active.id, view.id), "पसंद में जोड़ दिया।")
          }
        />
      </Row>

      {view.tier === 2 && (
        <View style={styles.card}>
          <Text style={styles.label}>पूरी जानकारी 🔒</Text>
          <Text style={styles.muted}>ये जानकारी सिर्फ़ रिश्ते की बात के लिए है; किसी और को न भेजें।</Text>
          {privateFields.map((field) => (
            <Line key={field.key} label={field.label} value={display(field.key)} />
          ))}
          {view.hasKundli && <PrivateImage url={api.memberKundliUrl(view.id, active.id)} label="कुंडली" />}
          {view.state === "connected" && view.requestId && (
            <Pressable
              onPress={() =>
                Alert.alert("जुड़ाव ख़त्म करें?", "दोनों एक-दूसरे की पूरी जानकारी नहीं देख पाएँगे।", [
                  { text: "नहीं" },
                  { text: "हाँ", onPress: () => act(() => api.respond(view.requestId!, "revoke"), "जुड़ाव ख़त्म कर दिया।") },
                ])
              }
            >
              <Text style={{ color: colors.maroon, marginTop: 8 }}>जुड़ाव ख़त्म करें</Text>
            </Pressable>
          )}
        </View>
      )}

      {reporting ? (
        <ReportBox
          profileId={view.id}
          onDone={(text) => {
            setReporting(false);
            setMessage(text);
          }}
        />
      ) : (
        <Row>
          <Button title="⚑ Report करें" onPress={() => setReporting(true)} />
          <Button
            title="⛔ Block करें"
            onPress={() =>
              Alert.alert("Block करें?", "ये आपको और आप इन्हें नहीं देख पाएँगे।", [
                { text: "नहीं" },
                {
                  text: "हाँ",
                  onPress: async () => {
                    try {
                      await api.block(active.id, view.id);
                      router.back();
                    } catch (caught) {
                      setMessage(errorMessage(caught));
                    }
                  },
                },
              ])
            }
          />
        </Row>
      )}
    </Screen>
  );
}

export default function MemberProfile() {
  return (
    <NeedsProfile>
      <Detail />
    </NeedsProfile>
  );
}
