const React = require('react');
const ReactNative = require('react-native');

module.exports = {
  ...ReactNative.Animated,
  default: ReactNative.Animated,
  Easing: ReactNative.Easing,
  Extrapolation: {
    CLAMP: 'clamp',
    EXTEND: 'extend',
    IDENTITY: 'identity',
  },
  FadeIn: {},
  FadeOut: {},
  runOnJS: fn => fn,
  runOnUI: fn => fn,
  useAnimatedGestureHandler: () => ({}),
  useAnimatedProps: updater => updater(),
  useAnimatedReaction: () => undefined,
  useAnimatedRef: () => React.createRef(),
  useAnimatedScrollHandler: handler => handler,
  useAnimatedStyle: updater => updater(),
  useDerivedValue: processor => ({value: processor()}),
  useSharedValue: value => ({value}),
  withDelay: (_delay, animation) => animation,
  withSpring: value => value,
  withTiming: value => value,
};
