// सिर्फ़ test APK (eas.json का "preview"): आपके कंप्यूटर के server से http पर जुड़ने की छूट।
// Play Store वाली (production) build में ये कुछ नहीं बदलता, वहाँ सिर्फ़ https चलता है।
const { withAndroidManifest } = require("expo/config-plugins");

module.exports = (config) =>
  process.env.EXPO_PUBLIC_TEST_BUILD === "1"
    ? withAndroidManifest(config, (result) => {
        result.modResults.manifest.application[0].$["android:usesCleartextTraffic"] = "true";
        return result;
      })
    : config;
