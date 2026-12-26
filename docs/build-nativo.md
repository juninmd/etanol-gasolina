# Builds nativos

Como gerar o app para Android e iOS. Estes passos não rodam no CI.

## Android local

Os projetos nativos em `android/` e `ios/` foram regenerados com `expo prebuild` para o SDK 58. O `app.json` define, via plugin `expo-build-properties`, `compileSdkVersion 37`, `targetSdkVersion 36` e `buildToolsVersion 37.0.0`; o wrapper usa Gradle 9.4.1.

```bash
pnpm install
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# saída: android/app/build/outputs/apk/release/app-release.apk
```

O build de release está assinado com a **keystore de debug** versionada em `android/app/debug.keystore` (`signingConfig signingConfigs.debug`). Isso serve para testar, não para publicar: gere uma keystore própria antes de distribuir.

Para EAS:

```bash
pnpm build:android:preview    # APK, distribuição interna
pnpm build:android            # AAB de produção
```

O `eas.json` define `development` (dev client), `preview` (APK) e `production` (AAB). O submit de produção aponta para `./service-account-key.json` e para a track `internal`; esse arquivo não está no repositório.

## iOS

`pnpm ios` exige macOS com Xcode. O `app.json` define `bundleIdentifier: com.etanol.gasolina`. Não há script EAS de iOS no `package.json`; para distribuir, configure o build no EAS.
