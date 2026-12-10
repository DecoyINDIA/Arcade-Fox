plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The repository root holds the web arcade; the app bundles a verified copy of it.
val repoRoot = rootProject.projectDir.parentFile
val arcadeAssets = layout.buildDirectory.dir("generated/arcadeAssets")

// The Xolver download is signed with a local key kept out of Git (android/.signing/).
val websiteKeystore = rootProject.file(".signing/website.p12")
val websitePassword = rootProject.file(".signing/website.password")

val prepareArcadeAssets by tasks.registering(Exec::class) {
    description = "Copies the offline game payload and writes its integrity manifest."
    workingDir = repoRoot
    commandLine("node", "scripts/prepare-android-assets.cjs")
    inputs.files(
        fileTree(repoRoot) {
            include("arcade.html", "index.html", "assets/*.js", "assets/*.css", "assets/*.svg", "assets/art/**", "games/**", "scripts/prepare-android-assets.cjs")
        }
    )
    outputs.dir(arcadeAssets)
}

android {
    namespace = "com.decoyindia.candyarcade"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.decoyindia.candyarcade"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    sourceSets["main"].assets.srcDir(arcadeAssets)

    if (websiteKeystore.isFile && websitePassword.isFile) {
        signingConfigs.create("website") {
            storeFile = websiteKeystore
            storeType = "PKCS12"
            storePassword = websitePassword.readText().trim()
            keyPassword = storePassword
            keyAlias = "candy-arcade-website"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("website")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

tasks.named("preBuild") { dependsOn(prepareArcadeAssets) }

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.activity:activity-ktx:1.11.0")
    implementation("androidx.webkit:webkit:1.14.0")

    testImplementation("junit:junit:4.13.2")

    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
}
