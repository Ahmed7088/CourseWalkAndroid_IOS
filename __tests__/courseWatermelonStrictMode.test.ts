import { configureStore } from '@reduxjs/toolkit';
import NetInfo from '@react-native-community/netinfo';

jest.mock('axios', () => ({
  get: jest.fn(),
  post: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
}));

jest.mock('../app/utils', () => ({
  BaseUrl: 'https://example.com/api/',
  getToken: jest.fn().mockResolvedValue('test-token'),
}));

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: jest.fn().mockResolvedValue({ isConnected: true }),
  },
}));

describe('courseSlice Watermelon strict mode', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('rejects sync when Watermelon service is unavailable', async () => {
    jest.doMock('../app/services/WatermelonCourseSyncService', () => ({
      WatermelonCourseSyncService: null,
      assertWatermelonDbHealth: jest.fn(),
    }));

    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const module = require('../app/redux/features/courseSlice');
    const reducer = module.default;
    const { syncPendingCourseOperations } = module;

    const store = configureStore({
      reducer: {
        course: reducer,
      },
    });

    const result = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.rejected.match(result)).toBe(true);
    expect(store.getState().course.syncError).toBe('Failed to sync queued operations');
    expect(NetInfo.fetch).not.toHaveBeenCalled();
  });
});
