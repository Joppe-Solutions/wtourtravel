import Geolocation from '@react-native-community/geolocation';
import { Alert, Linking, PermissionsAndroid, Platform, Rationale } from 'react-native';
import { Camera, CameraPermissionStatus } from 'react-native-vision-camera';

export type PermissionResult = 'granted' | 'denied' | 'blocked';

let geolocationConfigured = false;

/** Configura o geolocation nativo (obrigatório no iOS antes de pedir autorização). */
export const configureGeolocation = (): void => {
  if (geolocationConfigured || Platform.OS !== 'ios') return;

  Geolocation.setRNConfiguration({
    skipPermissionRequests: false,
    authorizationLevel: 'whenInUse',
    locationProvider: 'auto',
  });
  geolocationConfigured = true;
};

const mapAndroidStatus = (status: string): PermissionResult => {
  switch (status) {
    case PermissionsAndroid.RESULTS.GRANTED:
      return 'granted';
    case PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN:
      return 'blocked';
    default:
      return 'denied';
  }
};

const mapVisionCameraStatus = (status: CameraPermissionStatus): PermissionResult => {
  switch (status) {
    case 'granted':
      return 'granted';
    case 'denied':
    case 'restricted':
      return 'blocked';
    case 'not-determined':
      return 'denied';
    default:
      return 'denied';
  }
};

const promptOpenSettings = (title: string, message: string) => {
  Alert.alert(title, message, [
    { text: 'Agora não', style: 'cancel' },
    { text: 'Abrir Ajustes', onPress: () => Linking.openSettings() },
  ]);
};

const verifyIosLocationAccess = (): Promise<PermissionResult> =>
  new Promise((resolve) => {
    Geolocation.getCurrentPosition(
      () => resolve('granted'),
      (error) => {
        if (error?.code === 1) {
          promptOpenSettings(
            'Localização bloqueada',
            'Habilite a localização nos ajustes do app para continuar utilizando o app.',
          );
          resolve('blocked');
          return;
        }
        resolve('denied');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  });

const requestIosLocationPermission = (): Promise<PermissionResult> =>
  new Promise((resolve) => {
    configureGeolocation();

    Geolocation.requestAuthorization(
      () => {
        void verifyIosLocationAccess().then(resolve);
      },
      () => resolve('denied'),
    );
  });

/**
 * Solicita permissão de localização.
 * Android: runtime via PermissionsAndroid (requer declaração no AndroidManifest).
 * iOS: requestAuthorization + validação via getCurrentPosition (requer Info.plist).
 */
export const requestLocationPermission = async (): Promise<PermissionResult> => {
  if (Platform.OS === 'ios') {
    return requestIosLocationPermission();
  }

  const rationale: Rationale = {
    title: 'Permissão de localização',
    message: 'Precisamos da sua localização para registrar embarques e calcular rotas.',
    buttonPositive: 'Permitir',
    buttonNegative: 'Agora não',
  };

  const fine = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    rationale,
  );

  let result = mapAndroidStatus(fine);

  if (result !== 'granted') {
    const coarse = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      rationale,
    );
    result = mapAndroidStatus(coarse);
  }

  if (result === 'blocked') {
    promptOpenSettings(
      'Localização bloqueada',
      'Habilite a localização nos ajustes do app para continuar utilizando o app.',
    );
  }

  return result;
};

/** Permissão estendida para rastreamento durante corrida (background). */
export const requestBackgroundLocationPermission = async (): Promise<PermissionResult> => {
  const base = await requestLocationPermission();
  if (base !== 'granted') return base;

  if (Platform.OS === 'ios') {
    Geolocation.setRNConfiguration({
      skipPermissionRequests: false,
      authorizationLevel: 'always',
      locationProvider: 'auto',
    });
    return new Promise((resolve) => {
      Geolocation.requestAuthorization(
        () => resolve('granted'),
        () => resolve('denied'),
      );
    });
  }

  if (Platform.Version >= 29) {
    const status = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
      {
        title: 'Localização em segundo plano',
        message:
          'Durante a corrida, usamos sua posição para o monitoramento da central, mesmo com o app minimizado.',
        buttonPositive: 'Permitir',
        buttonNegative: 'Agora não',
      },
    );
    return mapAndroidStatus(status);
  }

  return 'granted';
};

/**
 * Permissão de câmera via VisionCamera (cross-platform).
 * Android: requer `<uses-permission android:name="android.permission.CAMERA" />`.
 * iOS: requer `NSCameraUsageDescription` no Info.plist.
 */
export const requestCameraPermission = async (): Promise<PermissionResult> => {
  const current = Camera.getCameraPermissionStatus();
  if (current === 'granted') return 'granted';

  const status = await Camera.requestCameraPermission();
  const result = mapVisionCameraStatus(status);

  if (result === 'blocked') {
    promptOpenSettings(
      'Câmera bloqueada',
      'Habilite a câmera nos ajustes do app para registrar evidências obrigatórias.',
    );
  }

  return result;
};

export const getCameraPermissionStatus = (): PermissionResult => {
  return mapVisionCameraStatus(Camera.getCameraPermissionStatus());
};
