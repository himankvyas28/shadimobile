import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { server } from "../session.ts";
import { Button, ErrorText, styles } from "./ui.tsx";

/** सिर्फ़ test APK: server (आपका कंप्यूटर) न मिले तो उसका नया पता यहाँ डालें */
export function ServerAddress({ onSaved }: { onSaved: () => void }) {
  const [value, setValue] = useState(server.url().replace(/^https?:\/\//, "").replace(/\/api\/v1$/, ""));
  const [error, setError] = useState("");

  return (
    <View style={[styles.card, { gap: 10 }]}>
      <Text style={styles.label}>🛠 Server का पता (सिर्फ़ test APK)</Text>
      <Text style={styles.muted}>
        कंप्यूटर और फ़ोन एक ही network पर हों। कंप्यूटर का IPv4 पता "ipconfig" चलाकर देखें।
      </Text>
      <TextInput
        accessibilityLabel="Server का पता"
        value={value}
        onChangeText={setValue}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        style={[styles.input, Boolean(error) && styles.inputError]}
      />
      <ErrorText>{error}</ErrorText>
      <Button
        title="Save करके फिर जोड़ें"
        onPress={async () => {
          setError("");
          if (await server.set(value)) onSaved();
          else setError("पता ऐसे लिखें: 192.168.1.5:4000");
        }}
      />
    </View>
  );
}
