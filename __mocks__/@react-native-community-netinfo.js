const state = {
  isConnected: true,
  isInternetReachable: true,
  type: 'wifi',
};

module.exports = {
  __esModule: true,
  default: {
    addEventListener: jest.fn(listener => {
      listener(state);
      return jest.fn();
    }),
    fetch: jest.fn(() => Promise.resolve(state)),
  },
};
