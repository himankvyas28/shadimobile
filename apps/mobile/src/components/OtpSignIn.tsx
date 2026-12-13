import { ApiError, errorMessage } from "@samaj/shared";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useMe } from "../me.tsx";
import { api } from "../session.ts";
import { Button, colors, ErrorText, styles } from "./ui.tsx";

/** मोबाइल OTP से अंदर (सिर्फ़ जब server पर LOGIN_METHODS में otp हो; SMS का पैसा लगता है) */
export function OtpSignIn() {
  const { signIn } = useMe();
  const [step, setStep] = useState<"mobile" | "code">("mobile");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [devCode, setDevCode] = useState<string>();
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const fail = (caught: unknown) => {
    if (caught instanceof ApiError) setFields(caught.fields);
    setError(errorMessage(caught));
  };

  const send = async () => {
    setError("");
    setFields({});
    setBusy(true);
    try {
      const result = await api.sendOtp(mobile);
      setDevCode(result.devCode);
      setWait(result.resendAfterSeconds);
      setCode("");
      setStep("code");
    } catch (caught) {
      fail(caught);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError("");
    setFields({});
    setBusy(true);
    try {
      const result = await api.verifyOtp({ mobile, code, name: needsName ? name : undefined });
      await signIn(result.token);
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "name_required") setNeedsName(true);
      fail(caught);
      setBusy(false);
    }
  };

  const title = "मोबाइल OTP से";
  const link = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <Text style={[styles.text, { color: colors.maroon, textDecorationLine: "underline" }]}>{label}</Text>
    </Pressable>
  );

  if (step === "mobile") {
    return (
      <View style={[styles.card, { gap: 12 }]}>
        <Text style={styles.subtitle}>{title}</Text>
        <Text style={styles.text}>
          अपना मोबाइल नंबर लिखें। उस पर 6 अंक का OTP आएगा।
        </Text>
        <View style={styles.field}>
          <Text style={styles.label}>मोबाइल नंबर</Text>
          <TextInput
            accessibilityLabel="मोबाइल नंबर"
            value={mobile}
            onChangeText={setMobile}
            keyboardType="phone-pad"
            autoComplete="tel"
            style={styles.input}
          />
          <ErrorText>{fields.mobile}</ErrorText>
        </View>
        <ErrorText>{error}</ErrorText>
        <Button
          title={busy ? "भेज रहे हैं…" : "OTP भेजें"}
          primary
          disabled={busy || mobile.trim().length < 10}
          onPress={send}
        />
      </View>
    );
  }

  return (
    <View style={[styles.card, { gap: 12 }]}>
      <Text style={styles.subtitle}>{title}</Text>
      <Text style={styles.text}>{mobile} पर SMS से 6 अंक का OTP भेजा है।</Text>
      {link("नंबर बदलें", () => setStep("mobile"))}
      {devCode && <Text style={styles.testNote}>test mode: SMS नहीं जाता, OTP है {devCode}</Text>}
      <View style={styles.field}>
        <Text style={styles.label}>OTP</Text>
        <TextInput
          accessibilityLabel="OTP"
          value={code}
          onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={6}
          style={styles.input}
        />
        <ErrorText>{fields.code}</ErrorText>
      </View>
      {needsName && (
        <View style={styles.field}>
          <Text style={styles.label}>आपका पूरा नाम</Text>
          <TextInput accessibilityLabel="आपका पूरा नाम" value={name} onChangeText={setName} style={styles.input} />
          <ErrorText>{fields.name}</ErrorText>
        </View>
      )}
      <ErrorText>{error}</ErrorText>
      <Button
        title={busy ? "रुकिए…" : "अंदर जाएँ"}
        primary
        disabled={busy || code.length !== 6 || (needsName && name.trim().length < 2)}
        onPress={verify}
      />
      <Button
        title={wait > 0 ? `${wait} सेकंड बाद दोबारा भेजें` : "OTP दोबारा भेजें"}
        disabled={wait > 0 || busy}
        onPress={send}
      />
    </View>
  );
}
