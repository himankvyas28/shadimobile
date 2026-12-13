import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { enablePush, pushState, type PushState } from "../push.ts";
import { api } from "../session.ts";
import { Button, colors, ErrorText, Row, styles } from "./ui.tsx";

const DISMISS_KEY = "samaj.pushPromptHidden";

/** नई रिक्वेस्ट और संदेश की सूचना के लिए अनुमति। compact: घर वाला कार्ड ("अभी नहीं" के साथ) */
export function PushPrompt({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<PushState>("unsupported");
  const [hidden, setHidden] = useState(compact);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      const [current, config, dismissed] = await Promise.all([
        pushState(),
        api.pushConfig().catch(() => ({ enabled: false })),
        compact ? SecureStore.getItemAsync(DISMISS_KEY) : Promise.resolve(null),
      ]);
      setState(config.enabled ? current : "unsupported");
      setHidden(dismissed === "1");
    })().catch(() => {});
  }, [compact]);

  if (state === "unsupported" || hidden || (compact && state !== "off")) return null;

  if (state === "on") return <Text style={styles.muted}>🔔 इस फ़ोन पर सूचनाएँ चालू हैं।</Text>;
  if (state === "blocked") {
    return (
      <Text style={styles.muted}>
        🔕 सूचनाएँ बंद हैं। फ़ोन की Settings → Apps → 16 खेड़ा रिश्ते → Notifications में चालू करें।
      </Text>
    );
  }

  return (
    <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: colors.saffron, backgroundColor: colors.accentSoft }]}>
      <Text style={[styles.label, { fontSize: 16 }]}>🔔 सूचनाएँ चालू करें</Text>
      <Text style={{ color: colors.ink }}>नई रिक्वेस्ट, रिक्वेस्ट स्वीकार होने और नए संदेश की ख़बर तुरंत मिलेगी।</Text>
      <ErrorText>{error}</ErrorText>
      <Row>
        <Button
          primary
          disabled={busy}
          title={busy ? "रुकिए…" : "चालू करें"}
          onPress={async () => {
            setBusy(true);
            setError("");
            try {
              setState(await enablePush());
            } catch {
              setError("सूचनाएँ चालू नहीं हो पाईं। थोड़ी देर बाद फिर कोशिश करें।");
            } finally {
              setBusy(false);
            }
          }}
        />
        {compact && (
          <Button
            title="अभी नहीं"
            onPress={() => {
              setHidden(true);
              void SecureStore.setItemAsync(DISMISS_KEY, "1");
            }}
          />
        )}
      </Row>
    </View>
  );
}
