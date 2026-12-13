import type { Option } from "@samaj/shared";
import { useState } from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, colors, Row, styles } from "./ui.tsx";

interface Props {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}

/** कम विकल्प हों तो सीधे बटन, ज़्यादा हों तो सूची खुलती है */
export function Select({ label, value, options, onChange }: Props) {
  const [open, setOpen] = useState(false);

  if (options.length <= 6) {
    return (
      <Row>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${label}: ${option.label}`}
              onPress={() => onChange(option.value)}
              style={[styles.chip, selected && styles.chipOn]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </Row>
    );
  }

  const current = options.find((option) => option.value === value);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? "चुनें"}`}
        onPress={() => setOpen(true)}
        style={styles.input}
      >
        <Text style={[styles.text, !current && { color: colors.muted }]}>{current?.label ?? "चुनें ▾"}</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.screen}>
          <View style={{ padding: 16, gap: 10, flex: 1 }}>
            <Text style={styles.title}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(option) => option.value}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line }}
                >
                  <Text style={[styles.text, item.value === value && styles.label]}>{item.label}</Text>
                </Pressable>
              )}
            />
            <Button title="बंद करें" onPress={() => setOpen(false)} />
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}
