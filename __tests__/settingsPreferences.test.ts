import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_PDF_EXPORT_SETTINGS,
  loadNotificationSettingsPreferences,
  loadPdfExportSettingsPreferences,
  saveNotificationSettingsPreferences,
  savePdfExportSettingsPreferences,
} from '../app/utils/settingsPreferences';

describe('settings preferences', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('loads enabled defaults when no local preferences exist', async () => {
    await expect(loadNotificationSettingsPreferences()).resolves.toEqual(
      DEFAULT_NOTIFICATION_SETTINGS,
    );
    await expect(loadPdfExportSettingsPreferences()).resolves.toEqual(
      DEFAULT_PDF_EXPORT_SETTINGS,
    );
  });

  it('saves notification preferences while preserving missing defaults', async () => {
    const saved = await saveNotificationSettingsPreferences({
      ...DEFAULT_NOTIFICATION_SETTINGS,
      coachComments: false,
    });

    expect(saved.coachComments).toBe(false);
    expect(saved.syncFailures).toBe(true);
    await expect(loadNotificationSettingsPreferences()).resolves.toEqual(saved);
  });

  it('saves PDF export preferences while preserving missing defaults', async () => {
    const saved = await savePdfExportSettingsPreferences({
      ...DEFAULT_PDF_EXPORT_SETTINGS,
      includeQrCode: false,
      includeTrainingDiary: false,
    });

    expect(saved.includeQrCode).toBe(false);
    expect(saved.includeTrainingDiary).toBe(false);
    expect(saved.includeCoachComments).toBe(true);
    await expect(loadPdfExportSettingsPreferences()).resolves.toEqual(saved);
  });
});
