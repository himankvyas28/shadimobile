import { type AdminStats, errorMessage, type ReportGroup } from "@samaj/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { AdminOnly, AdminProfileRow, ReportLines } from "../../components/admin.tsx";
import { Button, colors, ErrorText, Row, Screen, styles } from "../../components/ui.tsx";
import { useMe } from "../../me.tsx";
import { api } from "../../session.ts";

function Tile({ value, label, warn }: { value: number; label: string; warn?: boolean }) {
  return (
    <View style={[styles.card, { minWidth: 140, flexGrow: 1 }, warn && { borderColor: colors.error }]}>
      <Text style={[styles.title, warn && { color: colors.error }]}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

function Dashboard() {
  const { account } = useMe();
  const [stats, setStats] = useState<AdminStats>();
  const [groups, setGroups] = useState<ReportGroup[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [nextStats, reports] = await Promise.all([api.admin.stats(), api.admin.reports()]);
      setStats(nextStats);
      setGroups(reports.items);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen>
      <Text style={styles.title}>
        {account?.role === "super_admin" ? "सुपर एडमिन" : "एडमिन"}: {account?.name}
      </Text>
      <ErrorText>{error}</ErrorText>
      <Row>
        <Button title="सदस्य" primary onPress={() => router.push("/admin/profiles")} />
        <Button title="परिवार की ओर से प्रोफ़ाइल" onPress={() => router.push("/admin/new")} />
      </Row>
      <Text style={styles.muted}>गोत्र, सेटिंग, एडमिन जोड़ना और हिसाब वेबसाइट के एडमिन पैनल में हैं।</Text>

      {stats && (
        <Row>
          <Tile value={stats.activeByGender.male ?? 0} label="चालू लड़के" />
          <Tile value={stats.activeByGender.female ?? 0} label="चालू लड़कियाँ" />
          <Tile value={stats.profilesByStatus.draft ?? 0} label="अधूरी प्रोफ़ाइल" />
          <Tile value={stats.profilesByStatus.hidden ?? 0} label="छिपी हुई" />
          <Tile value={stats.newThisWeek} label="इस हफ़्ते नई" />
          <Tile value={stats.reportedProfiles} label="प्रोफ़ाइल पर खुली Report" warn={stats.overThreshold > 0} />
        </Row>
      )}

      <Text style={styles.subtitle}>शिकायतें</Text>
      {groups.length === 0 && <Text style={styles.muted}>कोई खुली शिकायत नहीं।</Text>}
      {groups.map((group) => (
        <View key={group.profile.id} style={{ gap: 6 }}>
          {group.overThreshold && (
            <Text style={{ color: colors.error, fontWeight: "700" }}>⚠ {group.count} Report: फ़ैसला करें</Text>
          )}
          <AdminProfileRow profile={group.profile} />
          <ReportLines reports={group.reports} />
        </View>
      ))}
    </Screen>
  );
}

export default function AdminHome() {
  return (
    <AdminOnly>
      <Dashboard />
    </AdminOnly>
  );
}
