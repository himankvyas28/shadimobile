import type { AdminProfile, ReportEntry } from "@samaj/shared";
import { REPORT_REASON_LABELS } from "@samaj/shared";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { isAdminRole, useMe } from "../me.tsx";
import { Button, colors, Screen, styles } from "./ui.tsx";

export const STATUS_TEXT: Record<string, string> = {
  draft: "अधूरी",
  active: "चालू",
  hidden: "छिपी हुई",
  closed: "रिश्ता तय",
};

export const dateText = (value: string) =>
  new Date(value).toLocaleDateString("hi-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

/** एडमिन स्क्रीन सिर्फ़ एडमिन / सुपर एडमिन खाते को */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { account } = useMe();
  if (account === undefined) return <Screen><Text style={styles.text}>रुकिए…</Text></Screen>;
  if (!isAdminRole(account)) {
    return (
      <Screen>
        <Text style={styles.error}>ये खाता एडमिन नहीं है।</Text>
        <Button title="वापस" onPress={() => router.dismissTo("/")} />
      </Screen>
    );
  }
  return <>{children}</>;
}

export function AdminProfileRow({ profile }: { profile: AdminProfile }) {
  const family = profile.managers.map((manager) => manager.name).filter(Boolean).join(", ");
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/admin/profile/${profile.id}`)} style={styles.card}>
      <Text style={styles.label}>
        {profile.firstName} · {profile.memberCode}
      </Text>
      <Text style={styles.muted}>
        {profile.gender === "male" ? "लड़का" : "लड़की"} · {STATUS_TEXT[profile.status]}
        {profile.city ? ` · ${profile.city}` : ""}
        {family ? ` · परिवार: ${family}` : ""}
      </Text>
      {profile.openReports > 0 && (
        <Text style={{ color: colors.error, fontWeight: "700" }}>{profile.openReports} खुली Report</Text>
      )}
    </Pressable>
  );
}

export function ReportLines({ reports }: { reports: ReportEntry[] }) {
  return (
    <View style={{ gap: 6 }}>
      {reports.map((report, index) => (
        <Text key={index} style={styles.text}>
          • {REPORT_REASON_LABELS[report.reason]}
          {report.note ? `: "${report.note}"` : ""}
          {report.messageText ? `\n   चैट का संदेश: "${report.messageText}"` : ""}
          <Text style={styles.muted}>
            {" "}
            ({report.reporter ?? "सदस्य"}, {dateText(report.createdAt)})
          </Text>
        </Text>
      ))}
    </View>
  );
}
