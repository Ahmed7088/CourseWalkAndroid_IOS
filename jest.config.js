module.exports = {
  preset: 'react-native',
  cacheDirectory: '<rootDir>/.jest-cache',
  setupFiles: ['react-native-gesture-handler/jestSetup'],
  modulePathIgnorePatterns: ['<rootDir>/android/bugreport-.*\\.zip'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-gesture-handler|react-native-safe-area-context|react-native-screens|react-redux|@reduxjs/toolkit|immer|redux|redux-thunk|reselect|react-native-responsive-screen)/)',
  ],
  moduleNameMapper: {
    '^react-native-reanimated$': '<rootDir>/__mocks__/react-native-reanimated.js',
    '^react-native-linear-gradient$': '<rootDir>/__mocks__/react-native-linear-gradient.js',
    '^react-native-svg$': '<rootDir>/__mocks__/react-native-svg.js',
    '^react-native-vector-icons/(.*)$': '<rootDir>/__mocks__/react-native-vector-icons.js',
    '^@react-native-google-signin/google-signin$': '<rootDir>/__mocks__/@react-native-google-signin-google-signin.js',
    '^@invertase/react-native-apple-authentication$':
      '<rootDir>/__mocks__/@invertase-react-native-apple-authentication.js',
    '^@react-native-async-storage/async-storage$':
      '<rootDir>/node_modules/@react-native-async-storage/async-storage/jest/async-storage-mock.js',
    '^@react-native-community/netinfo$': '<rootDir>/__mocks__/@react-native-community-netinfo.js',
    '^@react-native-community/datetimepicker$':
      '<rootDir>/__mocks__/@react-native-community-datetimepicker.js',
    '^react-native-image-picker$': '<rootDir>/__mocks__/react-native-image-picker.js',
    '^react-native-keyboard-aware-scroll-view$':
      '<rootDir>/__mocks__/react-native-keyboard-aware-scroll-view.js',
    '^react-native-permissions$': '<rootDir>/__mocks__/react-native-permissions.js',
    '^react-native-dropdown-select-list$':
      '<rootDir>/__mocks__/react-native-dropdown-select-list.js',
    '^react-native-html-to-pdf$': '<rootDir>/__mocks__/react-native-html-to-pdf.js',
    '^react-native-share$': '<rootDir>/__mocks__/react-native-share.js',
    '^react-native-bootsplash$': '<rootDir>/__mocks__/react-native-bootsplash.js',
    '^jwt-decode$': '<rootDir>/__mocks__/jwt-decode.js',
    '\\.(lottie)$': '<rootDir>/__mocks__/lottieMock.js',
  },
};
