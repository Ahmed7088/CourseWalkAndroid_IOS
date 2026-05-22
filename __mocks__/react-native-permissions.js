module.exports = {
  PERMISSIONS: {
    ANDROID: {
      CAMERA: 'android.permission.CAMERA',
      READ_EXTERNAL_STORAGE: 'android.permission.READ_EXTERNAL_STORAGE',
      READ_MEDIA_IMAGES: 'android.permission.READ_MEDIA_IMAGES',
      POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS',
    },
    IOS: {
      CAMERA: 'ios.permission.CAMERA',
      PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY',
    },
  },
  RESULTS: {
    BLOCKED: 'blocked',
    GRANTED: 'granted',
    DENIED: 'denied',
    LIMITED: 'limited',
    UNAVAILABLE: 'unavailable',
  },
  check: jest.fn(() => Promise.resolve('granted')),
  checkNotifications: jest.fn(() => Promise.resolve({ status: 'granted', settings: {} })),
  openSettings: jest.fn(() => Promise.resolve()),
  request: jest.fn(() => Promise.resolve('granted')),
};
