import { ALL_FIELDS, type AdminProfileDetail, errorMessage, toValues } from "@samaj/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";
import { AdminOnly, dateText, ReportLines, STATUS_TEXT } from "../../../components/admin.tsx";
import { PrivateImage } from "../../../components/Photos.tsx";
import { Button, colors, ErrorText, Row, Screen, styles } from "../../../components/ui.tsx";
import { api } from "../../../session.ts";

function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [profile, setProfile] = useState<AdminProfileDetail>();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [hiding, setHiding] = useState(false);

  const load = useCallback(async () => {
    try {
      setProfile(await api.admin.profile(id));
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!profile) {
    return (
      <Screen>
        <Text style={styles.text}>{error || "रुकिए…"}</Text>
      </Screen>
    );
  }

  const act = async (action: () => Promise<unknown>, done: string) => {
    setMessage("");
    try {
      await action();
      setMessage(done);
      setHiding(false);
      setReason("");
      await load();
    } catch (caught) {
      setMessage(errorMessage(caught));
    }
  };
  const confirm = (title: string, text: string, run: () => void) =>
    Alert.alert(title, text, [{ text: "नहीं" }, { text: "हाँ", onPress: run }]);

  const values = toValues(profile.detail.data);
  const shown = ALL_FIELDS.filter((field) => values[field.key]);
  const display = (key: string) => {
    const field = ALL_FIELDS.find((item) => item.key === key)!;
    return field.options?.find((option) => option.value === values[key])?.label ?? values[key];
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: profile.memberCode }} />
      <Text style={styles.title}>
        {profile.firstName} · {STATUS_TEXT[profile.status]}
      </Text>
      <Text style={styles.muted}>
        बनी {dateText(profile.createdAt)}
        {profile.createdByAdmin ? ` · एडमिन ${profile.createdByAdminName ?? ""} ने परिवार की ओर से बनाई` : ""}
      </Text>
      {profile.moderation && (
        <Text style={styles.error}>
          {profile.moderation.kind === "account_blocked" ? "खाता block होने से छिपी" : "एडमिन ने छिपाई"}
          {profile.moderation.reason ? `: ${profile.moderation.reason}` : ""}
        </Text>
      )}
      {message ? <Text style={[styles.text, { color: colors.maroon }]}>{message}</Text> : null}

      {profile.reports.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.label}>Report ({profile.openReports} खुली)</Text>
          <ReportLines reports={profile.reports} />
        </View>
      )}

      <Row>
        {profile.status === "active" && !hiding && <Button title="प्रोफ़ाइल छिपाएँ" primary onPress={() => setHiding(true)} />}
        {profile.status === "hidden" && profile.moderation?.kind === "admin" && (
          <Button title="फिर दिखाएँ" onPress={() => act(() => api.admin.unhide(profile.id), "प्रोफ़ाइल फिर चालू।")} />
        )}
        {profile.openReports > 0 && (
          <Button
            title="Report ख़ारिज करें"
            onPress={() =>
              confirm("Report ख़ारिज करें?", "प्रोफ़ाइल चालू रहेगी।", () =>
                act(() => api.admin.dismissReports(profile.id), "Report ख़ारिज कर दीं।"),
              )
            }
          />
        )}
        <Button title="जानकारी बदलें" onPress={() => router.push(`/profile/${profile.id}/candidate?admin=1`)} />
      </Row>
      {hiding && (
        <View style={styles.card}>
          <Text style={styles.label}>छिपाने का कारण (परिवार को दिखेगा नहीं, हिसाब में रहेगा)</Text>
          <TextInput value={reason} onChangeText={setReason} maxLength={300} style={styles.input} />
          <Text style={styles.muted}>जुड़े हुए परिवारों को सावधान रहने की सूचना जाएगी।</Text>
          <Row>
            <Button
              title="छिपाएँ"
              primary
              disabled={reason.trim().length < 3}
              onPress={() =>
                act(async () => {
                  const result = await api.admin.hide(profile.id, reason.trim());
                  return result;
                }, "प्रोफ़ाइल छिपा दी।")
              }
            />
            <Button title="रहने दें" onPress={() => setHiding(false)} />
          </Row>
        </View>
      )}

      <Text style={styles.subtitle}>परिवार का खाता</Text>
      {profile.managers.map((manager) => (
        <View key={manager.accountId} style={styles.card}>
          <Text style={styles.text}>
            {manager.name} · {[manager.email, manager.mobile].filter(Boolean).join(" · ")} · {manager.relation}
          </Text>
          {manager.status === "blocked" ? (
            <Button
              title="खाता चालू करें"
              onPress={() => act(() => api.admin.unblockAccount(manager.accountId), "खाता फिर चालू।")}
            />
          ) : (
            <Button
              title="खाता block करें"
              onPress={() =>
                confirm("खाता block करें?", "इस खाते की सारी प्रोफ़ाइल छिप जाएँगी।", () =>
                  act(() => api.admin.blockAccount(manager.accountId), "खाता block कर दिया।"),
                )
              }
            />
          )}
        </View>
      ))}

      <Text style={styles.subtitle}>फ़ोटो</Text>
      {profile.detail.photos.map((photo) => (
        <View key={photo.id} style={{ gap: 6 }}>
          <PrivateImage url={api.photoUrl(photo.id)} label="फ़ोटो" />
          <Button
            title="ये फ़ोटो हटाएँ"
            onPress={() =>
              confirm("फ़ोटो हटाएँ?", "परिवार नई फ़ोटो डाल सकता है।", () =>
                act(() => api.admin.removePhoto(photo.id), "फ़ोटो हटा दी।"),
              )
            }
          />
        </View>
      ))}

      <Text style={styles.subtitle}>पूरी जानकारी</Text>
      <View style={styles.card}>
        {shown.map((field) => (
          <Text key={field.key} style={styles.text}>
            <Text style={styles.muted}>{field.label}: </Text>
            {display(field.key)}
          </Text>
        ))}
      </View>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

export default function AdminProfileScreen() {
  return (
    <AdminOnly>
      <Detail />
    </AdminOnly>
  );
}
