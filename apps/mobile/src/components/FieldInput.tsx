import type { Field } from "@samaj/shared";
import { Pressable, Text, TextInput, View } from "react-native";
import { DateTimeField } from "./DateTimeField.tsx";
import { Select } from "./Select.tsx";
import { colors, ErrorText, Row, styles } from "./ui.tsx";

interface Props {
  field: Field;
  value: string;
  error?: string;
  suggestions?: string[];
  onChange: (value: string) => void;
}

export function FieldInput({ field, value, error, suggestions = [], onChange }: Props) {
  const matches = field.suggest
    ? suggestions.filter((item) => item !== value && item.startsWith(value)).slice(0, 6)
    : [];

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {field.label}
        {field.required ? <Text style={{ color: colors.maroon }}> *</Text> : null}
        {field.private ? <Text style={styles.muted}>{"  "}🔒 निजी</Text> : null}
      </Text>

      {field.type === "select" ? (
        <Select label={field.label} value={value} options={field.options ?? []} onChange={onChange} />
      ) : field.type === "date" || field.type === "time" ? (
        <DateTimeField mode={field.type} label={field.label} value={value} error={Boolean(error)} onChange={onChange} />
      ) : (
        <TextInput
          accessibilityLabel={field.label}
          value={value}
          onChangeText={onChange}
          multiline={field.type === "textarea"}
          autoCapitalize={field.type === "email" ? "none" : "sentences"}
          keyboardType={
            field.type === "phone"
              ? "phone-pad"
              : field.type === "email"
                ? "email-address"
                : field.type === "number"
                  ? "number-pad"
                  : "default"
          }
          style={[
            styles.input,
            field.type === "textarea" && { minHeight: 90, textAlignVertical: "top" },
            Boolean(error) && styles.inputError,
          ]}
        />
      )}

      {matches.length > 0 && (
        <Row>
          {matches.map((item) => (
            <Pressable key={item} accessibilityRole="button" onPress={() => onChange(item)} style={styles.chip}>
              <Text style={styles.chipText}>{item}</Text>
            </Pressable>
          ))}
        </Row>
      )}
      {field.hint ? <Text style={styles.muted}>{field.hint}</Text> : null}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}
