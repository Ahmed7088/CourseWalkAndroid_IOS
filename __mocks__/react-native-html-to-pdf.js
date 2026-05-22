module.exports = {
  generatePDF: jest.fn(() => Promise.resolve({filePath: 'mock.pdf'})),
};
