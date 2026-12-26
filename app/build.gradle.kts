import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// versionCode lấy từ version.txt (publish.ps1 tự tăng)
val appVersionCode = maxOf(1, rootProject.file("version.txt").readText().trim().toInt())
// Khoá ký cố định: bản mới chỉ cài đè được khi ký CÙNG khoá. Không đưa lên GitHub.
val keystoreProps = Properties().apply {
    rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}

android {
    namespace = "vn.tanktalk.game"
    compileSdk = 34
    defaultConfig {
        applicationId = "vn.tanktalk.game"
        minSdk = 26
        targetSdk = 34
        versionCode = appVersionCode
        versionName = "1.0.$appVersionCode"
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64") }
    }
    signingConfigs {
        if (keystoreProps.isNotEmpty()) create("release") {
            storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
            storePassword = keystoreProps.getProperty("storePassword")
            keyAlias = keystoreProps.getProperty("keyAlias")
            keyPassword = keystoreProps.getProperty("keyPassword")
        }
    }
    buildTypes {
        release { signingConfig = signingConfigs.findByName("release") }
    }
    buildFeatures { buildConfig = true }
    // Game nằm ở www/, model nghe giọng ở vendor/model: gom vào assets khi build
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("gameAssets"))
    androidResources { noCompress += listOf("mp3", "webp", "woff2") }
    packaging { jniLibs { useLegacyPackaging = true } } // nén thư viện .so cho APK nhỏ hơn
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

val gameAssets by tasks.registering(Sync::class) {
    from(rootProject.file("www")) { into("www") }
    from(rootProject.file("vendor/model-dl/vosk-model-small-en-us-0.15")) { into("model") }
    into(layout.buildDirectory.dir("gameAssets"))
}
tasks.named("preBuild") { dependsOn(gameAssets) }

dependencies {
    implementation("net.java.dev.jna:jna:5.13.0@aar")
    implementation("com.alphacephei:vosk-android:0.3.47@aar")
}
