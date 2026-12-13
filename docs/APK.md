# Android APK बनाना

APK Expo के cloud (EAS) पर बनती है। इस कंप्यूटर पर local build नहीं होगी (Java 17 चाहिए, यहाँ 11 है)।

## पहले से तैयार है

- `apps/mobile/eas.json`: `preview` = अपने test की APK, `production` = Play Store की build। दोनों में Firebase के मान डले हैं (गुप्त नहीं हैं)।
- Test APK कंप्यूटर के server से `http` पर जुड़ सकती है (`plugins/test-build-http.js`); production build में ये छूट नहीं है।
- Test APK में server न मिले तो लॉगिन स्क्रीन पर **Server का पता** वाला डिब्बा आता है। कंप्यूटर का IP बदलने पर दोबारा APK बनाने की ज़रूरत नहीं।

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

- कंप्यूटर पर server चालू रहे (`npm run dev`), और फ़ोन व कंप्यूटर एक ही network पर हों।
- कंप्यूटर का पता: `ipconfig` में Wi-Fi का **IPv4 Address**। `eas.json` में अभी `10.26.108.130` है।
- ये APK सिर्फ़ अपने test के लिए है, दूसरों को न दें: server `AUTH_MODE=dev` में है, जिसमें test खाते बिना password के खुलते हैं।

## लोगों को देने से पहले

Server किसी hosting पर डालना होगा (https पता), और `eas.json` के `production` में `EXAMPLE` की जगह वही पता। देखें [DEPLOY.md](DEPLOY.md)।
