import { errorMessage, type MemberCard, RELATION_OPTIONS, type RequestEntry } from "@samaj/shared";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { CardAction, MemberCardView, summary } from "../../components/member.tsx";
import { PrivateImage } from "../../components/Photos.tsx";
import { PushPrompt } from "../../components/PushPrompt.tsx";
import { Select } from "../../components/Select.tsx";
import { Button, colors, ErrorText, Row, shadow, styles } from "../../components/ui.tsx";
import { isAdminRole, useMe } from "../../me.tsx";
import { api } from "../../session.ts";

interface Filters {
  minAge: string;
  maxAge: string;
  city: string;
  gotra: string;
}
const EMPTY: Filters = { minAge: "", maxAge: "", city: "", gotra: "" };

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={[styles.card, { gap: 10, borderColor: colors.gold, backgroundColor: colors.accentSoft }]}>
      <Text style={[styles.label, { fontSize: 18, color: colors.maroon }]}>{title}</Text>
      {children}
    </View>
  );
}

/** प्रोफ़ाइल नहीं है, अधूरी है, छिपी है या रिश्ता तय: साफ़ बताओ आगे क्या करना है */
function ProfileStatus() {
  const { account, own, reload } = useMe();
  const [relation, setRelation] = useState("");
  const [error, setError] = useState("");

  if (!own) {
    return (
      <>
        <Notice title="स्वागत है! पहला कदम: प्रोफ़ाइल बनाएँ">
          <Text style={styles.text}>
            रिश्ते देखने और रिक्वेस्ट भेजने के लिए उस लड़के या लड़की की प्रोफ़ाइल बनाइए, जिसके लिए रिश्ता देख रहे
            हैं। 9 छोटे कदम हैं, हर कदम अपने-आप save होता है।
          </Text>
          <Text style={styles.muted}>एक मोबाइल नंबर से एक ही प्रोफ़ाइल बनती है।</Text>
          <Text style={styles.label}>आप उम्मीदवार के कौन हैं?</Text>
          <Select label="रिश्ता" value={relation} options={RELATION_OPTIONS} onChange={setRelation} />
          <Button
            title="प्रोफ़ाइल बनाना शुरू करें"
            primary
            disabled={!relation}
            onPress={() => router.push(`/profile/new/candidate?relation=${relation}`)}
          />
        </Notice>
        {isAdminRole(account) && (
          <Notice title={account?.role === "super_admin" ? "आप सुपर एडमिन हैं" : "आप एडमिन हैं"}>
            <Text style={styles.text}>शिकायतें, सदस्य और परिवार की ओर से प्रोफ़ाइल एडमिन पैनल में हैं।</Text>
            <Button title="एडमिन पैनल खोलें" primary onPress={() => router.push("/admin")} />
          </Notice>
        )}
      </>
    );
  }
  if (own.status === "draft") {
    return (
      <Notice title="आपकी प्रोफ़ाइल अधूरी है">
        <Text style={styles.text}>
          {own.firstName} ({own.memberCode}) की प्रोफ़ाइल पूरी करके Submit करें। उसके बाद ही रिश्ते दिखेंगे और
          दूसरे परिवार आपको देख पाएँगे।
        </Text>
        <Button title="प्रोफ़ाइल पूरी करें" primary onPress={() => router.push(`/profile/${own.id}/candidate`)} />
      </Notice>
    );
  }
  if (own.status === "hidden") {
    return (
      <Notice title="प्रोफ़ाइल अभी बंद है">
        <Text style={styles.text}>
          शिकायतों की जाँच के बाद एडमिन ने {own.memberCode} छिपाई है। समाज के एडमिन से बात करें।
        </Text>
      </Notice>
    );
  }
  return (
    <Notice title="बधाई हो! रिश्ता तय हो गया 🎉">
      <Text style={styles.text}>आपकी प्रोफ़ाइल खोज में नहीं दिखती। ज़रूरत हो तो फिर चालू कर सकते हैं।</Text>
      <ErrorText>{error}</ErrorText>
      <Button
        title="प्रोफ़ाइल फिर चालू करें"
        onPress={async () => {
          try {
            await api.reopenProfile(own.id);
            await reload();
          } catch (caught) {
            setError(errorMessage(caught));
          }
        }}
      />
    </Notice>
  );
}

/** घर पर सबसे ऊपर: आई हुई रिक्वेस्ट, वहीं स्वीकार / मना */
function IncomingRequests({ items, onChange }: { items: RequestEntry[]; onChange: () => Promise<void> }) {
  const { active } = useMe();
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const respond = async (entry: RequestEntry, action: "accept" | "decline") => {
    setError("");
    try {
      await api.respond(entry.id, action);
      setDone(
        action === "accept"
          ? `${entry.profile.firstName} से रिश्ता जुड़ गया 🎉 अब पता, मोबाइल दिखेगा और चैट कर सकते हैं।`
          : `${entry.profile.firstName} की रिक्वेस्ट मना कर दी।`,
      );
      await onChange();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  if (!active || (items.length === 0 && !done)) return null;
  return (
    <View style={[styles.card, { borderWidth: 2, borderColor: colors.saffron, backgroundColor: colors.accentSoft, gap: 10 }]}>
      {items.length > 0 && (
        <View>
          <Text style={[styles.subtitle, { marginTop: 0, color: colors.maroonDark }]}>
            💌 आपके लिए {items.length} नई रिक्वेस्ट
          </Text>
          <Text style={styles.muted}>स्वीकार करते ही दोनों परिवार पता, मोबाइल देख सकेंगे और चैट कर सकेंगे।</Text>
        </View>
      )}
      {done ? (
        <Pressable onPress={() => done.includes("🎉") && router.navigate("/chats")}>
          <Text style={[styles.text, { color: colors.success, fontWeight: "700" }]}>
            {done}
            {done.includes("🎉") ? " चैट खोलें →" : ""}
          </Text>
        </Pressable>
      ) : null}
      <ErrorText>{error}</ErrorText>
      {items.slice(0, 3).map((entry) => (
        <View key={entry.id} style={{ flexDirection: "row", gap: 10, alignItems: "center", backgroundColor: "#fff", borderRadius: 16, padding: 8, ...shadow }}>
          <Pressable onPress={() => router.push(`/p/${entry.profile.id}`)} style={{ flexDirection: "row", gap: 10, flex: 1, alignItems: "center" }}>
            <View style={{ width: 58, height: 58, borderRadius: 29, overflow: "hidden", backgroundColor: colors.soft }}>
              {entry.profile.primaryPhotoId ? (
                <PrivateImage
                  url={api.photoUrl(entry.profile.primaryPhotoId, active.id)}
                  label={entry.profile.firstName}
                  style={{ width: 58, height: 58, aspectRatio: 1, borderRadius: 29 }}
                />
              ) : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.maroonDark }]}>{entry.profile.firstName}</Text>
              <Text numberOfLines={1} style={styles.muted}>{summary(entry.profile)}</Text>
              <Text style={[styles.muted, { color: colors.maroon }]}>प्रोफ़ाइल देखें →</Text>
            </View>
          </Pressable>
          <View style={{ gap: 6 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => respond(entry, "accept")}
              style={({ pressed }) => [{ backgroundColor: colors.maroon, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 }, pressed && { opacity: 0.7 }]}
            >
              <Text style={{ color: "#fff", fontWeight: "700" }}>स्वीकार</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => respond(entry, "decline")}
              style={({ pressed }) => [{ borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 7, alignItems: "center" }, pressed && { opacity: 0.7 }]}
            >
              <Text style={{ color: colors.ink }}>मना</Text>
            </Pressable>
          </View>
        </View>
      ))}
      {items.length > 3 && <Button title={`सब ${items.length} रिक्वेस्ट देखें`} onPress={() => router.navigate("/requests")} />}
    </View>
  );
}

export default function Home() {
  const { account, active, reload } = useMe();
  const [showFilters, setShowFilters] = useState(false);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [items, setItems] = useState<MemberCard[]>([]);
  const [total, setTotal] = useState<number>();
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [incoming, setIncoming] = useState<RequestEntry[]>([]);
  const { setRequestCount } = useMe();

  const loadIncoming = useCallback(async () => {
    if (!active) return;
    const result = await api.requests(active.id).catch(() => undefined);
    if (!result) return;
    setIncoming(result.received);
    setRequestCount(result.received.length);
  }, [active, setRequestCount]);

  const load = useCallback(
    async (target: number) => {
      if (!active) return;
      setError("");
      try {
        const result = await api.browse({
          as: active.id,
          page: target,
          minAge: filters.minAge ? Number(filters.minAge) : undefined,
          maxAge: filters.maxAge ? Number(filters.maxAge) : undefined,
          city: filters.city.trim(),
          gotra: filters.gotra.trim(),
        });
        setItems((current) => (target === 1 ? result.items : [...current, ...result.items]));
        setTotal(result.total);
        setPage(target);
      } catch (caught) {
        setError(errorMessage(caught));
      }
    },
    [active, filters],
  );

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
  useFocusEffect(
    useCallback(() => {
      void load(1);
    }, [load]),
  );
  useFocusEffect(
    useCallback(() => {
      void loadIncoming();
    }, [loadIncoming]),
  );

  const set = (key: keyof Filters) => (text: string) => setDraft((current) => ({ ...current, [key]: text }));
  const looking = active?.gender === "male" ? "समाज की लड़कियाँ" : "समाज के लड़के";
  const filtered = Object.values(filters).some(Boolean);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await Promise.all([reload(), load(1), loadIncoming()]);
            setRefreshing(false);
          }}
        />
      }
    >
      <Text style={styles.testNote}>अभी test mode है: असली जानकारी या फ़ोटो न डालें।</Text>
      <LinearGradient
        colors={[colors.maroonDark, colors.maroon, "#C2335F"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 22, padding: 18, gap: 4, ...shadow, shadowOpacity: 0.25 }}
      >
        <Text style={{ color: "#fff", fontSize: 23, fontWeight: "800" }}>नमस्ते, {account?.name} 🙏</Text>
        <Text style={{ color: "rgba(255,255,255,0.88)", fontSize: 14 }}>
          {active
            ? `${active.firstName} (${active.memberCode}) के लिए रिश्ते · ${looking}`
            : "16 खेड़ा नागदा ब्राह्मण समाज के रिश्ते, एक जगह"}
        </Text>
      </LinearGradient>

      {active && (
        <IncomingRequests
          items={incoming}
          onChange={async () => {
            await Promise.all([loadIncoming(), reload()]);
          }}
        />
      )}

      {active && <PushPrompt compact />}

      {!active && <ProfileStatus />}

      {active && (
        <>
          <Row>
            <Pressable
              onPress={() => setShowFilters(!showFilters)}
              style={[styles.chip, filtered && styles.chipOn]}
              accessibilityRole="button"
            >
              <Text style={[styles.chipText, filtered && styles.chipTextOn]}>
                {showFilters ? "फ़िल्टर बंद करें" : filtered ? "फ़िल्टर लगे हैं ✓" : "फ़िल्टर (उम्र, शहर, गोत्र)"}
              </Text>
            </Pressable>
            {total !== undefined && <Text style={styles.muted}>{total} रिश्ते</Text>}
          </Row>
          {showFilters && (
            <View style={styles.card}>
              <Row>
                <TextInput placeholder="उम्र से" keyboardType="number-pad" value={draft.minAge} onChangeText={set("minAge")} style={[styles.input, { flex: 1 }]} />
                <TextInput placeholder="उम्र तक" keyboardType="number-pad" value={draft.maxAge} onChangeText={set("maxAge")} style={[styles.input, { flex: 1 }]} />
              </Row>
              <TextInput placeholder="शहर" value={draft.city} onChangeText={set("city")} style={styles.input} />
              <TextInput placeholder="गोत्र" value={draft.gotra} onChangeText={set("gotra")} style={styles.input} />
              <Row>
                <Button
                  title="खोजें"
                  primary
                  onPress={() => {
                    setFilters(draft);
                    setShowFilters(false);
                  }}
                />
                <Button
                  title="सब हटाएँ"
                  onPress={() => {
                    setDraft(EMPTY);
                    setFilters(EMPTY);
                  }}
                />
              </Row>
            </View>
          )}
          <ErrorText>{error}</ErrorText>
          {total === 0 && (
            <Notice title="अभी कोई रिश्ता नहीं मिला">
              <Text style={styles.text}>
                {filtered ? "फ़िल्टर कम करके देखें।" : "जैसे-जैसे समाज के परिवार जुड़ेंगे, यहाँ रिश्ते दिखेंगे।"}
              </Text>
            </Notice>
          )}
          {items.map((card) => (
            <MemberCardView key={card.id} card={card} footer={<CardAction card={card} />} />
          ))}
          {total !== undefined && items.length < total && <Button title="और दिखाएँ" onPress={() => load(page + 1)} />}
        </>
      )}
    </ScrollView>
  );
}
