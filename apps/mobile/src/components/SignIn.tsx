import { ApiError, errorMessage, firebaseErrorMessage, type LoginMethod } from "@samaj/shared";
import type { User } from "firebase/auth";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import {
  createEmailAccount,
  firebaseCode,
  firebaseReady,
  firebaseSignOut,
  googleReady,
  idTokenOf,
  inExpoGo,
  refreshVerified,
  resendVerification,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from "../firebase.ts";
import { useMe } from "../me.tsx";
import { api, isTestBuild } from "../session.ts";
import { OtpSignIn } from "./OtpSignIn.tsx";
import { ServerAddress } from "./ServerAddress.tsx";
import { Button, colors, ErrorText, Screen, shadow, styles } from "./ui.tsx";

type Config = { methods: LoginMethod[]; firebaseMissing: boolean; devLogin: boolean };

const Link = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}>
    <Text style={[styles.text, { color: colors.maroon, textDecorationLine: "underline" }]}>{label}</Text>
  </Pressable>
);

function Header() {
  return (
    <LinearGradient
      colors={[colors.maroonDark, colors.maroon, "#C2335F"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, paddingVertical: 22, alignItems: "center", gap: 6, ...shadow, shadowOpacity: 0.25 }}
    >
      <Image source={require("../../assets/icon.png")} style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: "#fff" }} />
      <Text style={{ color: "#fff", fontSize: 26, fontWeight: "800" }}>16 खेड़ा रिश्ते</Text>
      <Text style={{ color: "rgba(255,255,255,0.85)" }}>16 खेड़ा नागदा ब्राह्मण समाज</Text>
    </LinearGradient>
  );
}

/**
 * अंदर आने की स्क्रीन: Google से, या Email-Password से (दोनों मुफ़्त, Firebase)।
 * मोबाइल OTP सिर्फ़ तब, जब server पर चालू हो। एडमिन भी यहीं से आते हैं।
 */
export function SignIn() {
  const { signIn } = useMe();
  const [config, setConfig] = useState<Config>();
  const [admin, setAdmin] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<{ user: User; need: "verify" | "name" }>();

  const loadConfig = () => {
    setError("");
    api.authConfig().then(setConfig, (caught) => setError(errorMessage(caught)));
  };

  useEffect(loadConfig, []);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await work();
    } catch (caught) {
      setError(caught instanceof ApiError ? errorMessage(caught) : firebaseErrorMessage(firebaseCode(caught)));
    } finally {
      setBusy(false);
    }
  };

  /** Firebase ने पहचान पक्की की: अब हमारे server से token */
  const finish = async (user: User, givenName?: string) => {
    if (!user.emailVerified) {
      setPending({ user, need: "verify" });
      return;
    }
    try {
      const result = await api.firebaseLogin({ idToken: await idTokenOf(user), name: givenName });
      await firebaseSignOut();
      await signIn(result.token);
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "name_required") return setPending({ user, need: "name" });
      if (caught instanceof ApiError && caught.code === "email_not_verified") return setPending({ user, need: "verify" });
      throw caught;
    }
  };

  const submitEmail = () =>
    run(async () => {
      if (mode === "signup") {
        if (name.trim().length < 2) throw new ApiError(400, "name_required");
        if (password.length < 8) throw Object.assign(new Error(), { code: "auth/weak-password" });
        const user = await createEmailAccount(email, password);
        setPending({ user, need: "verify" });
        setNote(`${email.trim()} पर link भेजा है।`);
      } else {
        await finish(await signInWithEmail(email, password));
      }
    });

  if (!config) {
    return (
      <Screen>
        <Header />
        <Text style={[styles.text, { textAlign: "center" }]}>{error || "रुकिए…"}</Text>
        {isTestBuild && <ServerAddress onSaved={loadConfig} />}
      </Screen>
    );
  }

  if (pending?.need === "verify") {
    return (
      <Screen>
        <Header />
        <View style={[styles.card, { gap: 12 }]}>
          <Text style={styles.subtitle}>📧 अपना email पक्का करें</Text>
          <Text style={styles.text}>
            {pending.user.email} पर एक link भेजा है। उसे खोलकर दबाएँ (Spam / Promotions में भी देखें), फिर नीचे वाला
            बटन दबाएँ।
          </Text>
          {note ? <Text style={[styles.text, { color: colors.success }]}>{note}</Text> : null}
          <ErrorText>{error}</ErrorText>
          <Button
            title="मैंने link दबा दिया, अंदर चलें"
            primary
            disabled={busy}
            onPress={() =>
              run(async () => {
                if (!(await refreshVerified(pending.user))) {
                  setError("अभी email पक्का नहीं हुआ। Link दबाकर दोबारा कोशिश करें।");
                  return;
                }
                await finish(pending.user, name.trim() || undefined);
              })
            }
          />
          <Button
            title="Link दोबारा भेजें"
            disabled={busy}
            onPress={() =>
              run(async () => {
                await resendVerification(pending.user);
                setNote("Link दोबारा भेज दिया।");
              })
            }
          />
          <Link
            label="← वापस"
            onPress={() => {
              setPending(undefined);
              void firebaseSignOut();
            }}
          />
        </View>
      </Screen>
    );
  }

  if (pending?.need === "name") {
    return (
      <Screen>
        <Header />
        <View style={[styles.card, { gap: 12 }]}>
          <Text style={styles.subtitle}>पहली बार आए हैं, स्वागत है 🙏</Text>
          <Text style={styles.label}>आपका पूरा नाम</Text>
          <TextInput value={name} onChangeText={setName} autoComplete="name" style={styles.input} />
          <ErrorText>{error}</ErrorText>
          <Button
            title="आगे बढ़ें"
            primary
            disabled={busy || name.trim().length < 2}
            onPress={() => run(() => finish(pending.user, name.trim()))}
          />
        </View>
      </Screen>
    );
  }

  const firebaseOn = config.methods.includes("firebase") && firebaseReady;
  const tab = (value: "login" | "signup", label: string) => (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: mode === value }}
      onPress={() => setMode(value)}
      style={[
        { flex: 1, paddingVertical: 9, borderRadius: 999, alignItems: "center" },
        mode === value && { backgroundColor: "#fff", ...shadow },
      ]}
    >
      <Text style={{ fontWeight: "700", color: mode === value ? colors.maroon : colors.muted }}>{label}</Text>
    </Pressable>
  );

  return (
    <Screen>
      <Header />
      <View style={[styles.card, { gap: 12 }]}>
        <Text style={styles.subtitle}>{admin ? "एडमिन / सुपर एडमिन" : "अंदर आएँ"}</Text>
        <Text style={styles.muted}>
          {admin
            ? "उसी email से अंदर आएँ जो सुपर एडमिन ने एडमिन के रूप में जोड़ा है।"
            : "पहली बार आए हैं तो इसी से खाता बन जाएगा।"}
        </Text>

        {config.methods.includes("firebase") && !firebaseReady ? (
          <Text style={styles.testNote}>Google / Email लॉगिन की सेटिंग अभी बाक़ी है (Firebase)। तरीक़ा docs/FIREBASE.md में है।</Text>
        ) : null}

        {firebaseOn && (
          <>
            {googleReady ? (
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => run(async () => finish(await signInWithGoogle()))}
                style={({ pressed }) => [
                  { flexDirection: "row", gap: 10, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "#dadce0", borderRadius: 14, paddingVertical: 13, backgroundColor: "#fff" },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#4285F4" }}>G</Text>
                <Text style={{ fontSize: 16, fontWeight: "700", color: colors.ink }}>Google से अंदर आएँ</Text>
              </Pressable>
            ) : inExpoGo ? (
              <Text style={styles.muted}>Google से लॉगिन असली ऐप (APK) में चलेगा; Expo Go में Email से अंदर आएँ।</Text>
            ) : null}

            <View style={{ flexDirection: "row", padding: 4, borderRadius: 999, backgroundColor: colors.soft }}>
              {tab("login", "Email से अंदर आएँ")}
              {tab("signup", "नया खाता")}
            </View>

            {mode === "signup" && (
              <>
                <Text style={styles.label}>आपका पूरा नाम</Text>
                <TextInput value={name} onChangeText={setName} autoComplete="name" style={styles.input} />
              </>
            )}
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              style={styles.input}
            />
            <Text style={styles.label}>पासवर्ड{mode === "signup" ? " (कम से कम 8 अक्षर)" : ""}</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              style={styles.input}
            />
            {note ? <Text style={[styles.text, { color: colors.success }]}>{note}</Text> : null}
            <ErrorText>{error}</ErrorText>
            <Button
              title={busy ? "रुकिए…" : mode === "signup" ? "खाता बनाएँ" : "अंदर आएँ"}
              primary
              disabled={busy || !email.includes("@") || !password}
              onPress={submitEmail}
            />
            {mode === "login" && (
              <Link
                label="पासवर्ड भूल गए?"
                onPress={() =>
                  run(async () => {
                    if (!email.includes("@")) throw Object.assign(new Error(), { code: "auth/invalid-email" });
                    await sendPasswordReset(email);
                    setNote(`अगर ${email.trim()} से खाता है, तो पासवर्ड बदलने का link भेज दिया है।`);
                  })
                }
              />
            )}
          </>
        )}
        {!firebaseOn ? <ErrorText>{error}</ErrorText> : null}
        <Link label={admin ? "← सदस्य" : "आप एडमिन हैं? यहाँ से"} onPress={() => setAdmin(!admin)} />
      </View>

      {config.methods.includes("otp") && <OtpSignIn />}
      {config.devLogin && <TestAccounts />}
    </Screen>
  );
}

/** सिर्फ़ test mode (AUTH_MODE=dev): TEST_ACCOUNTS.md वाले खातों से एक बटन में अंदर */
function TestAccounts() {
  const { signIn } = useMe();
  const [items, setItems] = useState<{ email: string; name: string; role: string }[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    api.devAccounts().then((result) => setItems(result.items), () => setItems([]));
  }, []);

  if (!items?.length) return null;
  return (
    <View style={[styles.card, { gap: 8, borderStyle: "dashed" }]}>
      <Text style={styles.subtitle}>🧪 Test खाते (सिर्फ़ test mode)</Text>
      <Text style={styles.muted}>असली लॉन्च में ये हिस्सा नहीं दिखेगा।</Text>
      <ErrorText>{error}</ErrorText>
      {items.map((item) => (
        <Pressable
          key={item.email}
          accessibilityRole="button"
          onPress={async () => {
            try {
              await signIn((await api.devLogin(item.email)).token);
            } catch (caught) {
              setError(errorMessage(caught));
            }
          }}
          style={({ pressed }) => [
            { borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 10, backgroundColor: "#fff" },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={styles.label}>{item.name}</Text>
          <Text style={styles.muted}>
            {item.role === "super_admin" ? "सुपर एडमिन" : item.role === "admin" ? "एडमिन" : "सदस्य"}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
