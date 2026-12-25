import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "br.com.tvmusic.player"
    compileSdk = 35
    defaultConfig {
        applicationId = "br.com.tvmusic.player"
        // A Fire TV guarda o ícone antigo pelo identificador: -PfireTv gera um app separado para ela.
        if (project.hasProperty("fireTv")) applicationIdSuffix = ".fire"
        minSdk = 25          // Fire OS 6 em diante; Google TV em diante
        targetSdk = 35
        versionCode = 21
        versionName = "1.2.9"
    }
    // Assinatura do APK público. A chave fica fora do repositório; sem ela, o release sai sem assinatura.
    val signing = file(System.getProperty("user.home") + "/.android/tvmusic-release.properties")
    if (signing.exists()) {
        val keys = Properties().apply { signing.inputStream().use { load(it) } }
        signingConfigs.create("release") {
            storeFile = file(keys.getProperty("storeFile"))
            storePassword = keys.getProperty("storePassword")
            keyAlias = keys.getProperty("keyAlias")
            keyPassword = keys.getProperty("keyPassword")
        }
        buildTypes.getByName("release").signingConfig = signingConfigs.getByName("release")
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

// Em pasta sincronizada (iCloud), cópias "arquivo 2" quebram a compilação: -PbuildRoot=/outra/pasta
providers.gradleProperty("buildRoot").orNull?.let { layout.buildDirectory.set(file("$it/app")) }
