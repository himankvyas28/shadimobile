import { errorMessage, MAX_PHOTOS, type ProfileDetail } from "@samaj/shared";
import { File } from "expo-file-system";
import { Image, type ImageStyle } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Text, View } from "react-native";
import { api } from "../session.ts";
import { Button, colors, ErrorText, Row, styles } from "./ui.tsx";

/** गैलरी से चुनी फ़ोटो → upload वाला form। चुनना रद्द हो तो खाली सूची। */
async function pickPhotos(limit: number): Promise<FormData[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    quality: 0.8,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, limit).map((asset) => {
    const form = new FormData();
    // Expo का fetch { uri } वाला पुराना तरीक़ा नहीं लेता; File object चाहिए
    form.append("photo", new File(asset.uri) as unknown as Blob);
    return form;
  });
}

/** फ़ोटो फ़ोन के disk पर cache नहीं होती */
export function PrivateImage({ url, label, style }: { url: string; label: string; style?: ImageStyle }) {
  return (
    <Image
      accessibilityLabel={label}
      source={{ uri: url, headers: api.authHeaders() }}
      cachePolicy="none"
      contentFit="cover"
      style={[{ width: "100%", aspectRatio: 3 / 4, borderRadius: 10, backgroundColor: colors.soft }, style]}
    />
  );
}

function useAction(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    await reload().catch(() => {});
    setBusy(false);
  };
  return { busy, error, run };
}

interface Props {
  profile: ProfileDetail;
  reload: () => Promise<void>;
}

export function Photos({ profile, reload }: Props) {
  const { busy, error, run } = useAction(reload);
  const room = MAX_PHOTOS - profile.photos.length;

  return (
    <>
      <Text style={styles.text}>
        1 से {MAX_PHOTOS} फ़ोटो डालें। मुख्य फ़ोटो सबको दिखेगी, बाक़ी रिक्वेस्ट स्वीकार होने पर।
      </Text>
      <Row>
        {profile.photos.map((photo) => (
          <View key={photo.id} style={{ width: "47%", gap: 6 }}>
            <PrivateImage url={api.photoUrl(photo.id)} label="प्रोफ़ाइल फ़ोटो" />
            {photo.isPrimary ? (
              <Text style={[styles.label, { textAlign: "center" }]}>मुख्य फ़ोटो</Text>
            ) : (
              <Button title="मुख्य बनाएँ" disabled={busy} onPress={() => run(() => api.makePrimary(photo.id))} />
            )}
            <Button title="हटाएँ" disabled={busy} onPress={() => run(() => api.deletePhoto(photo.id))} />
          </View>
        ))}
      </Row>
      {room > 0 && (
        <Button
          title={busy ? "रुकिए…" : "+ फ़ोटो चुनें"}
          disabled={busy}
          onPress={() =>
            run(async () => {
              for (const form of await pickPhotos(room)) await api.uploadPhoto(profile.id, form);
            })
          }
        />
      )}
      <ErrorText>{error}</ErrorText>
    </>
  );
}

export function Kundli({ profile, reload }: Props) {
  const { busy, error, run } = useAction(reload);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        कुंडली की फ़ोटो <Text style={styles.muted}>🔒 निजी</Text>
      </Text>
      {profile.hasKundli && !busy && (
        <View style={{ width: "60%", gap: 6 }}>
          <PrivateImage url={api.kundliUrl(profile.id)} label="कुंडली" />
          <Button title="हटाएँ" onPress={() => run(() => api.deleteKundli(profile.id))} />
        </View>
      )}
      <Button
        title={busy ? "रुकिए…" : profile.hasKundli ? "दूसरी फ़ोटो चुनें" : "+ कुंडली चुनें"}
        disabled={busy}
        onPress={() =>
          run(async () => {
            const [form] = await pickPhotos(1);
            if (form) await api.uploadKundli(profile.id, form);
          })
        }
      />
      <ErrorText>{error}</ErrorText>
    </View>
  );
}
