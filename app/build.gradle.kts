plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "br.com.tvmusic.player"
    compileSdk = 35
    defaultConfig {
        applicationId = "br.com.tvmusic.player"
        minSdk = 25          // Fire OS 6 em diante; Google TV em diante
        targetSdk = 35
        versionCode = 12
        versionName = "1.2.0"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
