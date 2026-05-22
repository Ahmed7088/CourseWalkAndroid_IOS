const React = require('react');
const {ScrollView} = require('react-native');

module.exports = {
  KeyboardAwareScrollView: props =>
    React.createElement(ScrollView, props, props.children),
};
