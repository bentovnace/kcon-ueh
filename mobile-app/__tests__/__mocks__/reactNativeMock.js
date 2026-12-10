module.exports = {
  Platform: {
    OS: 'android',
    select: (obj) => (obj && 'android' in obj ? obj.android : obj?.default),
  },
  Linking: {
    openURL: jest.fn(async () => true),
  },
};
