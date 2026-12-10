# QR Code Generator

A private QR code generator. **No ads, no tracking, no permissions.** Everything happens on your device.

- **Web:** <https://qr.chadbillanderson.com>
- **Android:** Google Play (coming soon)

## Features
- Text and URL codes, full UTF-8 (emoji and non-Latin scripts work)
- Wi-Fi codes (`WIFI:` format, special characters escaped) that phones join when scanned
- Error correction L / M / Q / H, custom colours, PNG size from 256 to 2048 px
- PNG and SVG download, and copy to clipboard. On Android these go through the system share sheet.

## Privacy
The web page is static files. Codes are generated in your browser by a vendored copy of
[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), with no CDN and no third-party
requests. The Android app wraps the same files with [Capacitor](https://capacitorjs.com/) and
**doesn't request the INTERNET permission**, so it can't contact any server. See [PRIVACY.md](PRIVACY.md).

## Layout
```
web/          the app itself: plain HTML/CSS/JS, no build step (served as-is by the website)
android/      Capacitor Android project (web/ is copied in by `npx cap sync`)
fastlane/     Play Store / F-Droid listing text
.github/      CI: debug APK on every push; signed AAB on tags v*
```

## Develop
Web: serve `web/` with any static server, e.g. `python3 -m http.server -d web`.

Android (needs Node ≥ 24, JDK 21, Android SDK):
```sh
npm ci
npx cap sync android
cd android && ./gradlew assembleDebug    # app/build/outputs/apk/debug/app-debug.apk
```

## Release
Push a tag such as `v1.0.0`. The `release` workflow builds a signed AAB with the upload key from the
repository secrets and attaches it to a GitHub Release. Then upload it in Play Console.
versionName comes from the tag; versionCode is derived from it (`v1.2.3` → `10203`).

Repository secrets: `UPLOAD_KEYSTORE_B64` (base64 of the .jks), `UPLOAD_KEYSTORE_PASSWORD`,
`UPLOAD_KEY_ALIAS`, `UPLOAD_KEY_PASSWORD`.

## License
MIT. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md).
