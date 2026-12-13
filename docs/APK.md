# Android APK बनाना

APK Expo के cloud (EAS) पर बनती है। इस कंप्यूटर पर local build नहीं होगी (Java 17 चाहिए, यहाँ 11 है)।

## पहले से तैयार है

- `apps/mobile/eas.json`: `preview` = APK, `production` = Play Store की build। दोनों में Firebase के मान और Render वाले server का पता (`https://samaj16kheda-api.onrender.com/api/v1`) डला है।
- कंप्यूटर के server से APK जाँचनी हो, तो `preview` के `env` में अपना पता और `EXPO_PUBLIC_TEST_BUILD: "1"` डालें; तभी `http` चलता है और लॉगिन स्क्रीन पर **Server का पता** वाला डिब्बा आता है।

## APK बनाना (PowerShell में, एक-एक करके)

1. `cd C:\NagdaBsamaj\apps\mobile`
2. `npx eas-cli@latest login` (अपना Expo खाता)
3. `$env:EAS_NO_VCS=1; $env:EAS_PROJECT_ROOT="C:\NagdaBsamaj"; npx eas-cli@latest build -p android --profile preview`
   - पूछे "create an EAS project?" → `y`
   - पूछे "Generate a new Android Keystore?" → `y`
4. आख़िर में मिले link से APK फ़ोन में डालें।

`EAS_NO_VCS` इसलिए कि ये folder git repo नहीं है।

## Google लॉगिन के लिए SHA-1 (एक बार)

1. `npx eas-cli@latest credentials -p android` → profile `preview` → **SHA1 Fingerprint** copy करें (या expo.dev → project → Credentials)।
2. Firebase console (Himank वाला खाता) → Project settings → Your apps → Android app → **Add fingerprint** → paste → Save।
3. APK दोबारा बनाने की ज़रूरत नहीं; कुछ मिनट बाद "Google से अंदर आएँ" चलने लगता है।

## Test करते समय

- कंप्यूटर चालू रखने या एक network पर होने की ज़रूरत नहीं; APK Render वाले server से जुड़ती है।
- Free plan में server सो जाता है: पहली बार खुलने में क़रीब 1 मिनट लग सकता है।
- किसी प्रोफ़ाइल फ़ोटो पर हल्का watermark (सदस्य ID और तारीख़) दिख रहा है या नहीं, जाँच लें।

## लोगों को देने से पहले

Test प्रोफ़ाइल हटाएँ: `npm run test-users -w server -- --remove`। देखें [DEPLOY.md](DEPLOY.md)।


- कंप्यूटर पर server चालू रहे (`npm run dev`), और फ़ोन व कंप्यूटर एक ही network पर हों।
- कंप्यूटर का पता: `ipconfig` में Wi-Fi का **IPv4 Address**। `eas.json` में अभी `10.26.108.130` है।
- ये APK सिर्फ़ अपने test के लिए है, दूसरों को न दें: server `AUTH_MODE=dev` में है, जिसमें test खाते बिना password के खुलते हैं।

## लोगों को देने से पहले

Server किसी hosting पर डालना होगा (https पता), और `eas.json` के `production` में `EXAMPLE` की जगह वही पता। देखें [DEPLOY.md](DEPLOY.md)।
