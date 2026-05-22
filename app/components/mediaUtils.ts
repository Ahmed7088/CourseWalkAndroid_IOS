import {
  CameraOptions,
  ImageLibraryOptions,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import { Alert, Linking, Platform } from 'react-native';
import { check, openSettings, PERMISSIONS, request, RESULTS } from 'react-native-permissions';

const isAndroid = Platform.OS === 'android';
const isAndroid33Plus = isAndroid && Number(Platform.Version) >= 33;

function goToSettingsAlert(_title?: string, _message?: string) {
  openSettings().catch(() => Linking.openSettings());
}

export const requestPermissions = async (forCamera = false): Promise<boolean> => {
  if (isAndroid) {
    if (forCamera) {
      const status = await check(PERMISSIONS.ANDROID.CAMERA);
      if (status === RESULTS.GRANTED) return true;

      const req = await request(PERMISSIONS.ANDROID.CAMERA);
      if (req === RESULTS.GRANTED) return true;

      if (req === RESULTS.BLOCKED) {
        goToSettingsAlert('Camera permission needed', 'Camera access is blocked. Please enable it in Settings.');
      } else {
        Alert.alert('Camera permission needed', 'Please allow camera access to continue.');
      }
      return false;
    }

    if (isAndroid33Plus) {
      return true;
    } else {
      const status = await check(PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE);
      if (status === RESULTS.GRANTED) return true;

      const req = await request(PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE);
      if (req === RESULTS.GRANTED) return true;

      if (req === RESULTS.BLOCKED) {
        goToSettingsAlert('Photos permission needed', 'Storage access is blocked. Please enable it in Settings.');
      } else {
        Alert.alert('Photos permission needed', 'Please allow storage access to continue.');
      }
      return false;
    }
  }

  if (forCamera) {
    const status = await check(PERMISSIONS.IOS.CAMERA);
    if (status === RESULTS.GRANTED) return true;

    const req = await request(PERMISSIONS.IOS.CAMERA);
    if (req === RESULTS.GRANTED) return true;

    if (req === RESULTS.BLOCKED) {
      goToSettingsAlert('Camera permission needed', 'Camera access is blocked. Please enable it in Settings.');
    } else {
      Alert.alert('Camera permission needed', 'Please allow camera access to continue.');
    }
    return false;
  } else {
    const status = await check(PERMISSIONS.IOS.PHOTO_LIBRARY);
    if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) return true;

    const req = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
    if (req === RESULTS.GRANTED || req === RESULTS.LIMITED) return true;

    if (req === RESULTS.BLOCKED) {
      goToSettingsAlert('Photos permission needed', 'Photos access is blocked. Please enable it in Settings.');
    } else {
      Alert.alert('Photos permission needed', 'Please allow photos access to continue.');
    }
    return false;
  }
};

export const handleImagePicker = async (setImage: (asset: any) => void) => {
  const permissionGranted = await requestPermissions(false);
  if (!permissionGranted) return;

  const options: ImageLibraryOptions = {
    mediaType: 'photo',
    quality: 0.5,
    selectionLimit: 1,
  };

  const result = await launchImageLibrary(options);
  if (result?.assets?.length) {
    setImage(result.assets[0]);
  }
};

export const launchCameraImage = async (setImage: (asset: any) => void) => {
  const permissionGranted = await requestPermissions(true);
  if (!permissionGranted) return;

  const options: CameraOptions = {
    mediaType: 'photo',
    quality: 0.5,
    saveToPhotos: false,
  };

  const response = await launchCamera(options);
  if (response?.assets?.length) {
    setImage(response.assets[0]);
  }
};
