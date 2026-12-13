import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { parseDateInput } from "@samaj/shared";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { colors, styles } from "./ui.tsx";

const pad = (n: number) => String(n).padStart(2, "0");

/** "05-08-2000" या "14:30" → Date (फ़ोन के समय में) */
function toDate(mode: "date" | "time", value: string): Date {
  if (mode === "date") {
    const iso = parseDateInput(value);
    if (iso) {
      const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
      return new Date(y, m - 1, d);
    }
    // ख़ाली हो तो 25 साल पहले से शुरू, ताकि साल ज़्यादा न घुमाना पड़े
    const start = new Date();
    start.setFullYear(start.getFullYear() - 25);
    return start;
  }
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  const date = new Date();
  date.setHours(match ? Number(match[1]) : 6, match ? Number(match[2]) : 0, 0, 0);
  return date;
}

const fromDate = (mode: "date" | "time", date: Date) =>
  mode === "date"
    ? `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`
    : `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** जन्म तारीख़ और जन्म समय: टाइप करने की जगह फ़ोन का calendar और घड़ी */
export function DateTimeField({
  mode,
  label,
  value,
  error,
  onChange,
}: {
  mode: "date" | "time";
  label: string;
  value: string;
  error?: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const handle = (event: DateTimePickerEvent, date?: Date) => {
    // Android पर dialog अपने-आप बंद होता है; iOS पर नीचे खुला रहता है
    if (Platform.OS === "android") setOpen(false);
    if (event.type === "set" && date) onChange(fromDate(mode, date));
  };

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || "चुनें"}`}
        onPress={() => setOpen((current) => !current)}
        style={[styles.input, { flexDirection: "row", alignItems: "center", gap: 8 }, error && styles.inputError]}
      >
        <Text style={{ fontSize: 18 }}>{mode === "date" ? "📅" : "🕒"}</Text>
        <Text style={{ fontSize: 16, color: value ? colors.ink : colors.muted }}>
          {value || (mode === "date" ? "तारीख़ चुनें" : "समय चुनें")}
        </Text>
        {value ? (
          <Text
            accessibilityRole="button"
            accessibilityLabel="हटाएँ"
            onPress={() => onChange("")}
            style={{ marginLeft: "auto", color: colors.muted, fontSize: 16, paddingHorizontal: 6 }}
          >
            ✕
          </Text>
        ) : null}
      </Pressable>
      {open && (
        <DateTimePicker
          value={toDate(mode, value)}
          mode={mode}
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
          minimumDate={mode === "date" ? new Date(1940, 0, 1) : undefined}
          maximumDate={mode === "date" ? new Date() : undefined}
          onChange={handle}
        />
      )}
    </View>
  );
}
