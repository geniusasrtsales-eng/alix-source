plugins {
  id("com.android.application")
  id("com.google.gms.google-services")
}

android {
  namespace = "com.alix.app"
  compileSdk = 34

  defaultConfig {
    applicationId = "com.alix.app"
    minSdk = 24
    targetSdk = 34
    versionCode = 19
    versionName = "1.1.17"
  }

  // The app predates Gradle: manifest and sources live at the module root.
  sourceSets["main"].manifest.srcFile("../AndroidManifest.xml")
  sourceSets["main"].java.srcDirs("../src")
  sourceSets["main"].res.srcDirs("../res", "../src/main/res")

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_1_8
    targetCompatibility = JavaVersion.VERSION_1_8
  }

  signingConfigs {
    create("release") {
      storeFile = file("../alix-release.keystore")
      storePassword = "alix-release-2026"
      keyAlias = "alix"
      keyPassword = "alix-release-2026"
      enableV1Signing = true
      enableV2Signing = true
      enableV3Signing = true
      enableV4Signing = true
    }
  }

  buildTypes {
    getByName("release") {
      isMinifyEnabled = false
      signingConfig = signingConfigs.getByName("release")
    }
  }
}

dependencies {
  implementation(platform("com.google.firebase:firebase-bom:35.2.0"))
  implementation("com.google.firebase:firebase-messaging")
  implementation("androidx.core:core:1.13.1")
}
