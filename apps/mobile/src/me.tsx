import { type Account, ApiError, type ProfileSummary } from "@samaj/shared";
import * as SecureStore from "expo-secure-store";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { disablePush, refreshPush } from "./push.ts";
import { api, session } from "./session.ts";

const ACTIVE = "samaj.activeProfile";

interface MeState {
  account: Account | null | undefined;
  profiles: ProfileSummary[];
  active?: ProfileSummary;
  setActive: (profileId: string) => void;
  reload: () => Promise<void>;
  /** OTP जाँच के बाद मिला token */
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  unread: number;
  setUnread: (count: number) => void;
  /** चैट के बिना पढ़े संदेश */
  chatUnread: number;
  setChatUnread: (count: number) => void;
  /** आई हुई, अभी जवाब बाक़ी रिक्वेस्ट */
  requestCount: number;
  setRequestCount: (count: number) => void;
  /** अपनी (एक ही) प्रोफ़ाइल, किसी भी हालत में */
  own?: ProfileSummary;
}

const MeContext = createContext<MeState | null>(null);

export const isAdminRole = (account?: Account | null) =>
  account?.role === "admin" || account?.role === "super_admin";

export function MeProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>();
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [requestCount, setRequestCount] = useState(0);

  const reload = useCallback(async () => {
    if (!session.get()) {
      setAccount(null);
      return;
    }
    try {
      const me = await api.me();
      setAccount(me.account);
      setProfiles(me.profiles);
      const notes = await api.notifications().catch(() => ({ items: [] }));
      setUnread(notes.items.filter((item) => !item.read).length);
      const live = me.profiles.find((profile) => profile.status === "active");
      if (live) {
        const [chats, requests] = await Promise.all([
          api.chats(live.id).catch(() => ({ items: [] })),
          api.requests(live.id).catch(() => ({ received: [] })),
        ]);
        setChatUnread(chats.items.reduce((sum, item) => sum + item.unread, 0));
        setRequestCount(requests.received.length);
      }
    } catch (caught) {
      if (caught instanceof ApiError && caught.status > 0 && caught.status < 500) await session.clear();
      setAccount(null);
    }
  }, []);

  useEffect(() => {
    SecureStore.getItemAsync(ACTIVE).then(setActiveId, () => {});
    void reload();
  }, [reload]);

  // पहले से अनुमति हो तो इस फ़ोन का push token ताज़ा
  const accountId = account?.accountId;
  useEffect(() => {
    if (accountId) void refreshPush();
  }, [accountId]);

  const activeProfiles = profiles.filter((profile) => profile.status === "active");
  const active = activeProfiles.find((profile) => profile.id === activeId) ?? activeProfiles[0];

  const value: MeState = {
    account,
    profiles,
    active,
    setActive: (profileId) => {
      setActiveId(profileId);
      void SecureStore.setItemAsync(ACTIVE, profileId);
    },
    reload,
    signIn: async (token) => {
      await session.set(token);
      await reload();
    },
    signOut: async () => {
      await disablePush();
      await api.logout().catch(() => {});
      await session.clear();
      await SecureStore.deleteItemAsync(ACTIVE);
      setAccount(null);
      setProfiles([]);
    },
    unread,
    setUnread,
    chatUnread,
    setChatUnread,
    requestCount,
    setRequestCount,
    own: active ?? profiles[0],
  };
  return <MeContext value={value}>{children}</MeContext>;
}

export function useMe(): MeState {
  const value = useContext(MeContext);
  if (!value) throw new Error("MeProvider नहीं लगा");
  return value;
}
