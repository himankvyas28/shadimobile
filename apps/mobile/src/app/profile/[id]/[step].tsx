import {
  ApiError,
  CONSENT_POINTS,
  errorMessage,
  type ProfileDetail,
  STEPS,
  toPayload,
  toValues,
  validateFields,
  type Values,
} from "@samaj/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { FieldInput } from "../../../components/FieldInput.tsx";
import { Kundli, Photos } from "../../../components/Photos.tsx";
import { Button, ErrorText, Row, Screen, styles } from "../../../components/ui.tsx";
import { api } from "../../../session.ts";

export default function WizardStep() {
  const params = useLocalSearchParams<{
    id: string;
    step: string;
    relation?: string;
    admin?: string;
    familyName?: string;
    familyLogin?: string;
  }>();
  const { id, step: stepId } = params;
  const [profile, setProfile] = useState<ProfileDetail>();
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [gotras, setGotras] = useState<string[]>([]);

  const isNew = id === "new";
  // एडमिन किसी परिवार की ओर से भर रहा है: प्रोफ़ाइल परिवार के खाते पर बनती है
  const adminMode = params.admin === "1";
  const suffix = adminMode ? "?admin=1" : "";
  const index = STEPS.findIndex((item) => item.id === stepId);
  const step = STEPS[index]!;

  const show = useCallback((next: ProfileDetail) => {
    setProfile(next);
    setValues(toValues(next.data));
  }, []);
  const reload = useCallback(async () => setProfile(await api.getProfile(id)), [id]);

  useEffect(() => {
    if (!isNew) api.getProfile(id).then(show, (caught) => setMessage(errorMessage(caught)));
  }, [id, isNew, show]);

  useEffect(() => {
    if (step.id === "community") {
      api.gotras().then((result) => setGotras(result.gotras), () => {});
    }
  }, [step.id]);

  // stack हमेशा [सूची, अभी वाला कदम]: फ़ोन का back सूची पर ले जाए, "पीछे" पिछले कदम पर
  const goTo = (target: number) => router.replace(`/profile/${id}/${STEPS[target]!.id}${suffix}`);

  const save = async () => {
    const found = validateFields(step.fields, values);
    setErrors(found);
    setMessage("");
    if (Object.keys(found).length) {
      setMessage("ऊपर लाल निशान वाली जानकारी ठीक करें।");
      return;
    }

    setBusy(true);
    try {
      if (step.id === "consent") {
        show(await api.submitProfile(id));
      } else if (!step.fields.length) {
        goTo(index + 1);
      } else {
        const payload = toPayload(step.fields, values);
        if (isNew) {
          const relation = params.relation ?? "self";
          const created = adminMode
            ? await api.admin.createProfile({
                ...payload,
                relation,
                account: { name: params.familyName ?? "", login: params.familyLogin ?? "" },
              })
            : await api.createProfile({ ...payload, relation });
          // "new" वाली screen हट जाती है, ताकि दोबारा दबाने पर दूसरी प्रोफ़ाइल न बने
          router.replace(`/profile/${created.id}/${STEPS[index + 1]!.id}${suffix}`);
        } else {
          show(await api.updateProfile(id, payload));
          goTo(index + 1);
        }
      }
    } catch (caught) {
      if (caught instanceof ApiError) setErrors(caught.fields);
      setMessage(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const title = <Stack.Screen options={{ title: `कदम ${index + 1} / ${STEPS.length}` }} />;
  if (!isNew && !profile) {
    return (
      <Screen>
        {title}
        <Text style={styles.text}>{message || "रुकिए…"}</Text>
      </Screen>
    );
  }

  const done = step.id === "consent" && profile?.status === "active";
  const otherStepErrors = Object.entries(errors).filter(
    ([key]) => !step.fields.some((field) => field.key === key),
  );

  return (
    <Screen>
      {title}
      <Text style={styles.title}>{step.title}</Text>

      {step.fields.map((field) => (
        <FieldInput
          key={field.key}
          field={field}
          value={values[field.key] ?? ""}
          error={errors[field.key]}
          suggestions={gotras}
          onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
        />
      ))}

      {step.id === "kundli" && profile && <Kundli profile={profile} reload={reload} />}
      {step.id === "photos" && profile && <Photos profile={profile} reload={reload} />}

      {step.id === "consent" &&
        (done ? (
          <Text style={styles.text}>प्रोफ़ाइल {profile?.memberCode} चालू है।</Text>
        ) : (
          <>
            {CONSENT_POINTS.map((point) => (
              <Text key={point} style={styles.text}>
                • {point}
              </Text>
            ))}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
              onPress={() => setAgreed(!agreed)}
              style={[styles.chip, agreed && styles.chipOn]}
            >
              <Text style={[styles.chipText, agreed && styles.chipTextOn]}>
                {agreed ? "☑" : "☐"} मैं सहमत हूँ
              </Text>
            </Pressable>
          </>
        ))}

      <ErrorText>{message}</ErrorText>
      {otherStepErrors.map(([key, text]) => {
        const target = STEPS.findIndex((item) =>
          key === "photos" ? item.id === "photos" : item.fields.some((field) => field.key === key),
        );
        return (
          <Pressable key={key} accessibilityRole="button" onPress={() => target >= 0 && goTo(target)}>
            <Text style={[styles.error, { textDecorationLine: "underline" }]}>{text}</Text>
          </Pressable>
        );
      })}

      <Row>
        {index > 0 && <Button title="पीछे" onPress={() => goTo(index - 1)} />}
        {done ? (
          <Button
            title={adminMode ? "एडमिन पैनल" : "मेरी प्रोफ़ाइल"}
            primary
            onPress={() => router.dismissTo(adminMode ? "/admin" : "/")}
          />
        ) : (
          <Button
            title={busy ? "रुकिए…" : step.id === "consent" ? "Submit करें" : step.fields.length ? "Save करके आगे" : "आगे"}
            primary
            disabled={busy || (step.id === "consent" && !agreed)}
            onPress={save}
          />
        )}
      </Row>
    </Screen>
  );
}
