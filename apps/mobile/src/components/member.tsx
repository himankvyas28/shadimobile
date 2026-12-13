import {
  errorMessage,
  HEIGHT_OPTIONS,
  MANGLIK_LABELLED,
  MARITAL_OPTIONS,
  type MemberCard,
  type RequestState,
} from "@samaj/shared";
import { router } from "expo-router";
import { type ReactNode, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useMe } from "../me.tsx";
import { api } from "../session.ts";
import { PrivateImage } from "./Photos.tsx";
import { Button, colors, ErrorText, Row, Screen, styles } from "./ui.tsx";

const labelOf = (options: { value: string; label: string }[], value?: string | number) =>
  options.find((option) => option.value === String(value))?.label;

export const heightLabel = (cm?: number) => labelOf(HEIGHT_OPTIONS, cm)?.split(" (")[0] ?? "";
export const maritalLabel = (value?: string) => labelOf(MARITAL_OPTIONS, value) ?? "";
export const manglikLabel = (value?: string) => labelOf(MANGLIK_LABELLED, value) ?? "";
export const summary = (card: MemberCard) =>
  [`${card.age} साल`, heightLabel(card.heightCm), card.city].filter(Boolean).join(" · ");

/** आज का हो तो समय, वरना तारीख़ */
export const timeText = (value: string) => {
  const date = new Date(value);
  const today = new Date().toDateString() === date.toDateString();
  return date.toLocaleString("hi-IN", {
    timeZone: "Asia/Kolkata",
    ...(today ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short" }),
  });
};

export const STATE_LABELS: Record<string, string> = {
  none: "",
  sent: "रिक्वेस्ट भेजी",
  received: "इन्होंने रिक्वेस्ट भेजी",
  connected: "जुड़े हुए",
  declined_by_them: "मना किया",
  declined_by_me: "आपने मना किया",
};

export { NOTIFICATION_TEXT } from "@samaj/shared";

/** कार्ड के नीचे: प्रोफ़ाइल खोले बिना सीधे रिक्वेस्ट */
export function CardAction({ card }: { card: MemberCard }) {
  const { active, reload } = useMe();
  const [state, setState] = useState<RequestState>(card.state ?? "none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!active) return null;

  if (state === "none") {
    return (
      <>
        <Button
          primary
          disabled={busy}
          title={busy ? "भेज रहे हैं…" : "💌 रिक्वेस्ट भेजें"}
          onPress={async () => {
            setBusy(true);
            setError("");
            try {
              const result = await api.sendRequest(active.id, card.id);
              setState(result.status === "accepted" ? "connected" : "sent");
              void reload();
            } catch (caught) {
              setError(errorMessage(caught));
            } finally {
              setBusy(false);
            }
          }}
        />
        <ErrorText>{error}</ErrorText>
      </>
    );
  }
  if (state === "received") {
    return <Button primary title="इन्होंने रिक्वेस्ट भेजी है: जवाब दें" onPress={() => router.push("/requests")} />;
  }
  if (state === "connected") {
    return <Button title="✓ जुड़े हुए · चैट करें" onPress={() => router.push(`/p/${card.id}`)} />;
  }
  return (
    <Text style={{ fontWeight: "700", color: state === "sent" ? colors.success : colors.muted }}>
      {state === "sent" ? "✓ रिक्वेस्ट भेजी" : STATE_LABELS[state]}
    </Text>
  );
}

/** रिश्ते की सूची वाला कार्ड: बाईं ओर फ़ोटो, दाईं ओर ज़रूरी बातें */
export function MemberCardView({ card, footer }: { card: MemberCard; footer?: ReactNode }) {
  const { active } = useMe();
  return (
    <View style={[styles.card, { padding: 0, overflow: "hidden" }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${card.firstName}, ${summary(card)}`}
        onPress={() => router.push(`/p/${card.id}`)}
        style={({ pressed }) => [{ flexDirection: "row" }, pressed && { opacity: 0.7 }]}
      >
        <View style={{ width: 118 }}>
          {card.primaryPhotoId && active ? (
            <PrivateImage
              url={api.photoUrl(card.primaryPhotoId, active.id)}
              label={card.firstName}
              style={{ borderRadius: 0, height: 158, aspectRatio: undefined }}
            />
          ) : (
            <View style={{ height: 158, backgroundColor: colors.soft }} />
          )}
        </View>
        <View style={{ flex: 1, padding: 12, gap: 3 }}>
          <Text style={[styles.label, { fontSize: 18, color: colors.maroon }]}>
            {card.firstName} {card.shortlisted ? "★" : ""}
          </Text>
          <Text style={styles.text}>{summary(card)}</Text>
          <Text style={styles.muted}>{[card.education, card.occupation].filter(Boolean).join(" · ")}</Text>
          <Text style={styles.muted}>
            गोत्र {card.gotra} · {card.nativePlace}
          </Text>
          <Text style={[styles.muted, { fontSize: 12 }]}>{card.memberCode}</Text>
          {!footer && card.state && card.state !== "none" ? (
            <Text style={{ color: colors.saffron, fontWeight: "700", marginTop: 2 }}>{STATE_LABELS[card.state]}</Text>
          ) : null}
        </View>
      </Pressable>
      {footer ? <View style={{ paddingHorizontal: 12, paddingBottom: 12, paddingTop: 4 }}>{footer}</View> : null}
    </View>
  );
}

/** रिश्ते देखने के लिए अपनी चालू प्रोफ़ाइल चाहिए; कई हों तो किसकी ओर से */
export function NeedsProfile({ children }: { children: ReactNode }) {
  const { account, profiles, active, setActive } = useMe();
  if (account === undefined) return <Screen><Text style={styles.text}>रुकिए…</Text></Screen>;
  if (!account || !active) {
    return (
      <Screen>
        <Text style={styles.title}>पहले अपनी प्रोफ़ाइल पूरी करें</Text>
        <Text style={styles.text}>
          रिश्ते देखने और रिक्वेस्ट भेजने के लिए आपकी अपनी प्रोफ़ाइल चालू (submit) होनी चाहिए।
        </Text>
        <Button title="मेरी प्रोफ़ाइल" primary onPress={() => router.dismissTo("/")} />
      </Screen>
    );
  }
  const choices = profiles.filter((profile) => profile.status === "active");
  return (
    <>
      {choices.length > 1 && (
        <View style={{ padding: 10, backgroundColor: "#fff", borderBottomWidth: 1, borderColor: colors.line }}>
          <Text style={styles.muted}>किसके लिए देख रहे हैं:</Text>
          <Row>
            {choices.map((profile) => (
              <Pressable
                key={profile.id}
                onPress={() => setActive(profile.id)}
                style={[styles.chip, profile.id === active.id && styles.chipOn]}
              >
                <Text style={[styles.chipText, profile.id === active.id && styles.chipTextOn]}>
                  {profile.firstName}
                </Text>
              </Pressable>
            ))}
          </Row>
        </View>
      )}
      {children}
    </>
  );
}
