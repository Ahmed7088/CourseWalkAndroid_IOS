module.exports = {
  appleAuth: {
    Operation: {LOGIN: 'LOGIN'},
    Scope: {EMAIL: 'EMAIL', FULL_NAME: 'FULL_NAME'},
    performRequest: jest.fn(),
  },
};
