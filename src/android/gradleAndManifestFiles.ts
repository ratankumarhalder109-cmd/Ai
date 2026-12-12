export interface AndroidProjectFile {
  path: string;
  layer: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'toml' | 'markdown' | 'yaml' | 'properties';
  content: string;
}

export const GRADLE_AND_MANIFEST_FILES: AndroidProjectFile[] = [
  {
    path: '.github/workflows/build-apk.yml',
    layer: 'Cloud APK Builder (CI)',
    language: 'yaml',
    content: `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10.2'

      - name: Build Debug APK
        run: gradle assembleDebug --stacktrace

      - name: Upload AI-Yesmin-AI.apk
        uses: actions/upload-artifact@v4
        with:
          name: AI-Yesmin-AI-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`,
  },
  {
    path: 'gradle/wrapper/gradle-wrapper.properties',
    layer: 'Gradle',
    language: 'properties',
    content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.10.2-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
  },
  {
    path: 'README_PLACEMENT.md',
    layer: 'Documentation & Release Guide',
    language: 'markdown',
    content: `# AI Yesmin AI — Complete Android Studio Setup & Release Build Guide

## 1. Branding & Design System
- **App Name**: AI Yesmin AI
- **Taglines**: "Your Smart AI Assistant" (Splash) · "Chat • Create • Edit • Explore"
- **Palette**: Deep Navy (#050917), Neon Purple (#A855F7), Electric Blue (#38BDF8), Gold (#F59E0B)
- **Languages**: English (\`values/strings.xml\`) & Bengali (\`values-bn/strings.xml\`)

## 2. File Placement
Extract this archive into a folder named \`AIYesminAI/\` and open it in **Android Studio Ladybug (or newer)** with JDK 17.
Or push the extracted folder to GitHub to trigger \`.github/workflows/build-apk.yml\` and download the compiled \`app-debug.apk\` directly from GitHub Actions Artifacts without installing Android Studio.

## 3. Backend Security (No Secrets Inside APK)
- Never put \`GEMINI_API_KEY\` or \`ELEVENLABS_API_KEY\` into \`BuildConfig\` or Android source files.
- Deploy \`server.ts\` over HTTPS (e.g., Cloud Run) and set \`YESMIN_BACKEND_URL\` in \`app/build.gradle.kts\` to your HTTPS backend domain.
- \`YesminBackendService.kt\` communicates exclusively with your HTTPS backend using \`network_security_config.xml\` (\`cleartextTrafficPermitted="false"\`).

## 4. Generating a Signed Release APK & Android App Bundle (AAB)
1. **Create an upload keystore** (keep \`yesmin-release.jks\` private, never commit to git):
   \`\`\`bash
   keytool -genkey -v -keystore yesmin-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias yesmin_key
   \`\`\`
2. **Create \`keystore.properties\`** in the project root:
   \`\`\`properties
   storeFile=../yesmin-release.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=yesmin_key
   keyPassword=YOUR_KEY_PASSWORD
   \`\`\`
3. **Build Signed Release APK**:
   \`\`\`bash
   ./gradlew assembleRelease
   \`\`\`
   Output: \`app/build/outputs/apk/release/app-release.apk\`
4. **Build Signed Android App Bundle (AAB) for Google Play**:
   \`\`\`bash
   ./gradlew bundleRelease
   \`\`\`
   Output: \`app/build/outputs/bundle/release/app-release.aab\`

## 5. Android 13+ Real-Device Testing Checklist
- Enable USB Debugging on an Android 13+ device and install: \`adb install app/build/outputs/apk/release/app-release.apk\`
- Verify runtime permissions are requested **only when needed**:
  - \`RECORD_AUDIO\` when tapping Voice Assistant microphone
  - \`CAMERA\` when launching Camera Vision
  - \`READ_MEDIA_IMAGES\` (Android 13+) when opening Photo Editor
  - \`POST_NOTIFICATIONS\` (Android 13+) only if notifications are enabled
- Test Bengali (\`bn\`) and English (\`en\`) system locales and in-app switcher.
`,
  },
  {
    path: 'settings.gradle.kts',
    layer: 'Gradle',
    language: 'gradle',
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "AIYesminAI"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    layer: 'Gradle',
    language: 'gradle',
    content: `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
    alias(libs.plugins.ksp) apply false
}
`,
  },
  {
    path: 'gradle/libs.versions.toml',
    layer: 'Gradle',
    language: 'toml',
    content: `[versions]
agp = "8.7.3"
kotlin = "2.1.0"
ksp = "2.1.0-1.0.29"
coreKtx = "1.15.0"
coreSplashscreen = "1.0.1"
lifecycleRuntimeKtx = "2.8.7"
activityCompose = "1.10.0"
composeBom = "2025.01.00"
room = "2.6.1"
okhttp = "4.12.0"
securityCrypto = "1.1.0-alpha06"
camerax = "1.4.1"
billingKtx = "7.1.1"
coroutines = "1.9.0"

[libraries]
androidx-core-ktx = { group = "androidx.core", name = "core-ktx", version.ref = "coreKtx" }
androidx-core-splashscreen = { group = "androidx.core", name = "core-splashscreen", version.ref = "coreSplashscreen" }
androidx-lifecycle-runtime-ktx = { group = "androidx.lifecycle", name = "lifecycle-runtime-ktx", version.ref = "lifecycleRuntimeKtx" }
androidx-lifecycle-viewmodel-compose = { group = "androidx.lifecycle", name = "lifecycle-viewmodel-compose", version.ref = "lifecycleRuntimeKtx" }
androidx-activity-compose = { group = "androidx.activity", name = "activity-compose", version.ref = "activityCompose" }
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-ui-graphics = { group = "androidx.compose.ui", name = "ui-graphics" }
androidx-ui-tooling-preview = { group = "androidx.compose.ui", name = "ui-tooling-preview" }
androidx-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-material-icons-extended = { group = "androidx.compose.material", name = "material-icons-extended" }
androidx-room-runtime = { group = "androidx.room", name = "room-runtime", version.ref = "room" }
androidx-room-ktx = { group = "androidx.room", name = "room-ktx", version.ref = "room" }
androidx-room-compiler = { group = "androidx.room", name = "room-compiler", version.ref = "room" }
androidx-security-crypto = { group = "androidx.security", name = "security-crypto", version.ref = "securityCrypto" }
androidx-camera-core = { group = "androidx.camera", name = "camera-core", version.ref = "camerax" }
androidx-camera-camera2 = { group = "androidx.camera", name = "camera-camera2", version.ref = "camerax" }
androidx-camera-lifecycle = { group = "androidx.camera", name = "camera-lifecycle", version.ref = "camerax" }
androidx-camera-view = { group = "androidx.camera", name = "camera-view", version.ref = "camerax" }
billing-ktx = { group = "com.android.billingclient", name = "billing-ktx", version.ref = "billingKtx" }
okhttp = { group = "com.squareup.okhttp3", name = "okhttp", version.ref = "okhttp" }
kotlinx-coroutines-android = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-android", version.ref = "coroutines" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-android = { id = "com.android.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
ksp = { id = "com.google.devtools.ksp", version.ref = "ksp" }
`,
  },
  {
    path: 'app/build.gradle.kts',
    layer: 'Gradle',
    language: 'gradle',
    content: `import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.ksp)
}

val keystorePropertiesFile = rootProject.file("keystore.properties")
val keystoreProperties = Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(keystorePropertiesFile.inputStream())
}

android {
    namespace = "com.yesmin.ai"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.yesmin.ai"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        // Only store public HTTPS backend base URL here; API secrets stay on the server.
        buildConfigField("String", "BACKEND_BASE_URL", "\\"https://your-yesmin-backend.run.app\\"")
    }

    signingConfigs {
        if (keystorePropertiesFile.exists()) {
            create("release") {
                storeFile = file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            if (keystorePropertiesFile.exists()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)

    // Room SQLite Persistence
    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    ksp(libs.androidx.room.compiler)

    // Encrypted Local Preferences
    implementation(libs.androidx.security.crypto)

    // CameraX Vision
    implementation(libs.androidx.camera.core)
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)

    // Google Play Billing v7
    implementation(libs.billing.ktx)

    // Networking & Coroutines
    implementation(libs.okhttp)
    implementation(libs.kotlinx.coroutines.android)
}
`,
  },
  {
    path: 'app/proguard-rules.pro',
    layer: 'Gradle',
    language: 'gradle',
    content: `# Keep OkHttp and JSON payload classes
-dontwarn okhttp3.**
-dontwarn okio.**
-keepattributes Signature,InnerClasses,EnclosingMethod

# Keep Play Billing AIDL classes
-keep class com.android.vending.billing.** { *; }
-keep class com.android.billingclient.api.** { *; }
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Network -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Voice & Camera (requested strictly on feature use) -->
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-feature android:name="android.hardware.camera" android:required="false" />

    <!-- Android 13+ Scoped Media & Notifications -->
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission
        android:name="android.permission.READ_EXTERNAL_STORAGE"
        android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Contacts & Calling -->
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.CALL_PHONE" />
    <uses-permission android:name="android.permission.READ_PHONE_STATE" />
    <uses-permission android:name="android.permission.ANSWER_PHONE_CALLS" />

    <!-- Android 11+ Package Visibility -->
    <queries>
        <package android:name="com.google.android.youtube" />
        <package android:name="com.whatsapp" />
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
    </queries>

    <application
        android:name=".YesminApplication"
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:networkSecurityConfig="@xml/network_security_config"
        android:supportsRtl="true"
        android:theme="@style/Theme.YESMIN.Splash">

        <activity
            android:name=".ui.MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".calling.YesminInCallService"
            android:exported="true"
            android:permission="android.permission.BIND_INCALL_SERVICE">
            <meta-data
                android:name="android.telecom.IN_CALL_SERVICE_UI"
                android:value="false" />
            <intent-filter>
                <action android:name="android.telecom.InCallService" />
            </intent-filter>
        </service>
    </application>
</manifest>
`,
  },
  {
    path: 'app/src/main/res/xml/network_security_config.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Enforce HTTPS everywhere in release builds -->
    <base-config cleartextTrafficPermitted="false" />
</network-security-config>
`,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_background.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#050917"
        android:pathData="M0,0h108v108h-108z" />
</vector>
`,
  },
  {
    path: 'app/src/main/res/drawable/ic_launcher_foreground.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="64"
    android:viewportHeight="64">
    <!-- A-Shape Pillars -->
    <path
        android:pathData="M20,48 L30.5,21 C31.1,19.3 32.9,19.3 33.5,21 L44,48"
        android:strokeWidth="3.6"
        android:strokeColor="#38BDF8"
        android:strokeLineCap="round"
        android:strokeLineJoin="round" />
    <!-- Gold Crossbar -->
    <path
        android:pathData="M24.5,38 L39.5,38"
        android:strokeWidth="2.8"
        android:strokeColor="#F59E0B"
        android:strokeLineCap="round" />
    <!-- 4-Point Gold Star Apex -->
    <path
        android:fillColor="#FDE047"
        android:pathData="M32,12 L34,17.2 L39,19 L34,20.8 L32,26 L30,20.8 L25,19 L30,17.2 Z" />
</vector>
`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<resources>
    <string name="app_name">AI Yesmin AI</string>
    <string name="tagline_splash">Your Smart AI Assistant</string>
    <string name="tagline_brand">Chat • Create • Edit • Explore</string>
    <string name="cta_primary">Start Chatting</string>
    <string name="cta_secondary">Explore AI Tools</string>
    <string name="err_gemini_unavailable">Sir, Gemini se response nahi aa raha.</string>
    <string name="err_elevenlabs_unavailable">Sir, voice service temporarily unavailable hai.</string>
    <string name="err_mic_permission">Microphone permission required hai.</string>
    <string name="err_no_internet">Internet connection check kijiye.</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values-bn/strings.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<resources>
    <string name="app_name">AI Yesmin AI</string>
    <string name="tagline_splash">আপনার স্মার্ট এআই অ্যাসিস্ট্যান্ট</string>
    <string name="tagline_brand">চ্যাট • তৈরি • এডিট • এক্সপ্লোর</string>
    <string name="cta_primary">চ্যাট শুরু করুন</string>
    <string name="cta_secondary">এআই টুলস দেখুন</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    layer: 'Manifest & Resources',
    language: 'xml',
    content: `<resources>
    <style name="Theme.YESMIN.Splash" parent="Theme.SplashScreen">
        <item name="windowSplashScreenBackground">#050917</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/Theme.YESMIN</item>
    </style>

    <style name="Theme.YESMIN" parent="android:Theme.Material.NoActionBar">
        <item name="android:statusBarColor">#050917</item>
        <item name="android:navigationBarColor">#050917</item>
        <item name="android:windowBackground">#050917</item>
    </style>
</resources>
`,
  },
];
