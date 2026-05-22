const React = require('react');
const { View, Text } = require('react-native');

const createSvgComponent = name => ({ children, ...props }) =>
  React.createElement(View, { ...props, testID: props.testID || name }, children);

const Svg = createSvgComponent('Svg');

module.exports = {
  __esModule: true,
  default: Svg,
  Circle: createSvgComponent('Circle'),
  Ellipse: createSvgComponent('Ellipse'),
  Line: createSvgComponent('Line'),
  Polygon: createSvgComponent('Polygon'),
  Rect: createSvgComponent('Rect'),
  Text: ({ children, ...props }) =>
    React.createElement(Text, { ...props, testID: props.testID || 'SvgText' }, children),
};
