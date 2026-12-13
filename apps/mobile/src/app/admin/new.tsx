import { parseLoginId, RELATION_OPTIONS } from "@samaj/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { AdminOnly } from "../../components/admin.tsx";
import { Select } from "../../components/Select.tsx";
import { Button, ErrorText, Screen, styles } from "../../components/ui.tsx";

function NewForm() {
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const [relation, setRelation] = useState("");
  const valid = Boolean(parseLoginId(login));
  const ready = name.trim().length >= 2 && valid && relation;
  return (
    <Screen>
      <Text style={styles.text}>
        जिस परिवार के पास फ़ोन या जानकारी नहीं, उनकी ओर से प्रोफ़ाइल यहाँ भरें। प्रोफ़ाइल परिवार के email
        वाले खाते पर बनेगी; बाद में परिवार उसी email से (Google या Email-Password से) ख़ुद देख और बदल सकेगा। परिवार से अनुमति लेकर ही भरें।
      </Text>
      <View style={styles.field}>
        <Text style={styles.label}>परिवार के सदस्य का नाम</Text>
        <TextInput value={name} onChangeText={setName} style={styles.input} />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>परिवार का email</Text>
        <TextInput
          value={login}
          onChangeText={setLogin}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="जैसे sharma.family@gmail.com"
          style={styles.input}
        />
      </View>
      <Text style={styles.label}>ये उम्मीदवार के कौन हैं?</Text>
      <Select label="रिश्ता" value={relation} options={RELATION_OPTIONS} onChange={setRelation} />
      <ErrorText>{login && !valid ? "सही email लिखें।" : ""}</ErrorText>
      <Button
        title="फ़ॉर्म भरना शुरू करें"
        primary
        disabled={!ready}
        onPress={() =>
          router.push({
            pathname: "/profile/[id]/[step]",
            params: { id: "new", step: "candidate", admin: "1", relation, familyName: name.trim(), familyLogin: login.trim() },
          })
        }
      />
    </Screen>
  );
}

export default function AdminNew() {
  return (
    <AdminOnly>
      <NewForm />
    </AdminOnly>
  );
}
