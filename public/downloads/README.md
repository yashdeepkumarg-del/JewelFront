# Android Handheld APK Drop Folder

Build `mobile-android/` in Android Studio (`Build -> Build Bundle(s) / APK(s) -> Build APK(s)`) and copy the generated `.apk` file here as:

```text
web/public/downloads/jewelfront-mobile.apk
```

The **Download Android App** button on `/login` automatically serves this file via `/api/downloads/android`.
