import { THEME } from "@samaj/shared";
import type { ReactNode } from "react";
import { Dimensions, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";

/** रंग: packages/shared/src/theme.ts (वेबसाइट भी यही) */
export const colors = {
  maroon: THEME.primary,
  maroonDark: THEME.primaryDark,
  saffron: THEME.accent,
  gold: THEME.accent,
  accentSoft: THEME.accentSoft,
  cream: THEME.bg,
  ink: THEME.ink,
  muted: THEME.muted,
  line: THEME.line,
  soft: THEME.blush,
  success: THEME.success,
  successSoft: THEME.successSoft,
  error: THEME.error,
};

/** हल्की परछाईं: कार्ड हवा में तैरते लगें */
export const shadow = {
  shadowColor: THEME.primaryDark,
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
} as const;

/**
 * फ़ोन के नीचे वाले बटन (◁ ○ □) या gesture पट्टी की ऊँचाई।
 * कुछ Android फ़ोन ये 0 बताते हैं जबकि ऐप पूरी स्क्रीन पर फैला होता है;
 * तब 3 बटन वाली पट्टी जितनी (48) जगह मान लेते हैं, ताकि tab उनके पीछे न छिपें।
 */
export function useBottomSpace(): number {
  const insets = useSafeAreaInsets();
  const reported = Math.max(insets.bottom, initialWindowMetrics?.insets.bottom ?? 0);
  if (reported > 0 || Platform.OS !== "android") return reported;
  const screen = Dimensions.get("screen").height;
  const window = Dimensions.get("window").height;
  const statusBar = StatusBar.currentHeight ?? 0;
  const edgeToEdge = screen - window - statusBar < 24;
  return edgeToEdge ? 48 : 0;
}

/** Tab के अंदर नीचे की जगह tab पट्टी सँभालती है; बाक़ी स्क्रीन ख़ुद छोड़ें */
export function Screen({ children, inTabs }: { children: ReactNode; inTabs?: boolean }) {
  const bottom = useBottomSpace();
  return (
    <View style={[styles.screen, { paddingBottom: inTabs ? 0 : bottom }]}>
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.testNote}>अभी test mode है: असली जानकारी या फ़ोटो न डालें।</Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

interface ButtonProps {
  title: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}

export function Button({ title, onPress, primary, disabled }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        (disabled || pressed) && styles.faded,
      ]}
    >
      <Text style={[styles.buttonText, primary && styles.primaryText]}>{title}</Text>
    </Pressable>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <Text style={styles.error}>{children}</Text> : null;
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 18, paddingBottom: 40, gap: 14 },
  testNote: {
    backgroundColor: colors.accentSoft,
    padding: 8,
    borderRadius: 10,
    textAlign: "center",
    fontSize: 13,
    color: "#6b4a06",
  },
  title: { fontSize: 23, fontWeight: "800", color: colors.maroonDark },
  subtitle: { fontSize: 18, fontWeight: "700", color: colors.ink, marginTop: 10 },
  text: { fontSize: 16, color: colors.ink, lineHeight: 24 },
  muted: { fontSize: 13, color: colors.muted },
  label: { fontSize: 16, fontWeight: "600", color: colors.ink },
  field: { gap: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 17,
    color: colors.ink,
  },
  inputError: { borderColor: colors.error },
  error: { color: colors.error, fontSize: 14 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" },
  button: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    backgroundColor: "#fff",
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: "center",
  },
  primary: { backgroundColor: colors.maroon, borderColor: colors.maroon, ...shadow, shadowOpacity: 0.25 },
  buttonText: { fontSize: 16, color: colors.ink },
  primaryText: { color: "#fff", fontWeight: "700" },
  faded: { opacity: 0.55 },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 22,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  chipOn: { backgroundColor: colors.maroon, borderColor: colors.maroon },
  chipText: { fontSize: 16, color: colors.ink },
  chipTextOn: { color: "#fff", fontWeight: "700" },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    padding: 14,
    gap: 4,
    ...shadow,
  },
});
