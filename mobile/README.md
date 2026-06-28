# World Tour Travel - Driver App

Aplicativo mobile (React Native CLI / Bare Workflow) destinado a motoristas que operam transfers e tours receptivos. Funciona como o front-end operacional do sistema de gestão de frotas, atuando como uma **máquina de estados rígida** que garante o cumprimento do protocolo de atendimento, com suporte offline-first e rastreabilidade auditável.

## Stack

| Camada | Tecnologia |
| --- | --- |
| Framework | React Native CLI 0.75.x (Bare Workflow, **sem Expo**) |
| Linguagem | TypeScript (strict) |
| UI | `StyleSheet` nativo + Design System próprio (sem libs de UI) |
| Navegação | `@react-navigation/native-stack` + `@react-navigation/bottom-tabs` |
| Estado | Zustand + `react-native-mmkv` (persistência veloz) |
| Mapas | `react-native-maps` |
| Localização | `@react-native-community/geolocation` |
| Câmera | `react-native-vision-camera` |
| Animações | `react-native-reanimated` + `react-native-gesture-handler` |

## Arquitetura

O projeto segue uma variação de **Clean Architecture** com separação clara entre **Design System**, **Features** e **Infraestrutura**.

```
src/
├── components/
│   ├── base/                  # Design System (AppButton, AppText, AppInput, AppCard, SlideButton)
│   └── shared/                # Componentes compostos reutilizados entre features
├── features/                  # Cada feature isola UI + estado + serviços
│   ├── auth/
│   ├── home/
│   ├── ride/                  # Coração operacional: máquina de estados da corrida
│   │   ├── screens/           # ActiveRideScreen, EvidenceCaptureScreen, NoShowScreen
│   │   ├── components/        # RideCard, RideTimeline, etc.
│   │   ├── hooks/             # useRideState (state machine)
│   │   └── store/             # rideStore (Zustand + persist MMKV)
│   ├── activities/
│   └── profile/
├── navigation/                # RootNavigator, AuthStack, MainTabs
├── services/
│   ├── api/                   # Cliente HTTP + endpoints
│   ├── location/              # Wrapper de geolocalização
│   ├── permissions/           # Camera, location, etc.
│   └── storage/               # MMKV
├── theme/                     # Tokens (cores, tipografia, espaçamento)
├── types/                     # Tipos de domínio compartilhados
└── utils/                     # Linking, formatters, validators
```

### Princípios

1. **Design System primeiro:** toda UI nasce dos componentes em `components/base`. Telas nunca aplicam estilos crus de cor/tipografia — sempre via tokens do `theme`.
2. **Feature-first:** cada feature é autocontida (screens + hooks + store + services). Cross-imports entre features são proibidos; só via `components/shared` ou `services`.
3. **State machine pura:** o avanço entre etapas de uma corrida é regulado por `useRideState` (guard rails de transição). A UI nunca decide a próxima etapa, apenas dispara intents.
4. **Offline-first:** mutações relevantes (start/stop, evidências, no-show) são enfileiradas em MMKV e ressincronizadas pelo `syncService` quando a conectividade voltar.
5. **Auditabilidade:** toda captura de evidência carrega timestamp e GPS sobrepostos antes da confirmação, e cada transição registra (`actor`, `state`, `at`, `coords`).

## Setup

```bash
yarn install
cd ios && pod install && cd ..
yarn ios      # ou: yarn android
```

Atenção às permissões nativas (Info.plist e AndroidManifest.xml): `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, `NSLocationAlwaysAndWhenInUseUsageDescription`, `ACCESS_FINE_LOCATION`, `CAMERA`, `FOREGROUND_SERVICE_LOCATION`.

## Convenções

- Imports absolutos via aliases (`@components`, `@features`, `@theme`, ...).
- Componentes em pastas com `index.ts` + `*.styles.ts` + `*.types.ts` quando complexos.
- Sem `console.log` em código de produção (`eslint` enforça).
- Sem libs de UI prontas; tudo construído sobre `StyleSheet`.
