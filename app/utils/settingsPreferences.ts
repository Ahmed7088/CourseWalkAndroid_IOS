import AsyncStorage from '@react-native-async-storage/async-storage';

export const NOTIFICATION_SETTINGS_KEY = 'coursewalk:settings:notifications';
export const PDF_EXPORT_SETTINGS_KEY = 'coursewalk:settings:pdfExport';

export type NotificationSettingsPreferences = {
  coachComments: boolean;
  syncFailures: boolean;
  successfulUploads: boolean;
  courseActivity: boolean;
  diaryAndAnnotations: boolean;
};

export type PdfExportSettingsPreferences = {
  includeCourseMap: boolean;
  includeMediaAnnotations: boolean;
  includeCoachComments: boolean;
  includeTrainingDiary: boolean;
  includeQrCode: boolean;
  includeSignatureBlock: boolean;
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettingsPreferences = {
  coachComments: true,
  syncFailures: true,
  successfulUploads: true,
  courseActivity: true,
  diaryAndAnnotations: true,
};

export const DEFAULT_PDF_EXPORT_SETTINGS: PdfExportSettingsPreferences = {
  includeCourseMap: true,
  includeMediaAnnotations: true,
  includeCoachComments: true,
  includeTrainingDiary: true,
  includeQrCode: true,
  includeSignatureBlock: true,
};

const safeParse = <T>(raw: string | null, fallback: T): Partial<T> => {
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const mergeBooleans = <T extends Record<string, boolean>>(
  defaults: T,
  value: Partial<T>,
): T =>
  Object.keys(defaults).reduce<T>((next, key) => {
    const typedKey = key as keyof T;
    next[typedKey] = typeof value[typedKey] === 'boolean' ? value[typedKey] as T[keyof T] : defaults[typedKey];
    return next;
  }, { ...defaults });

export const normalizeNotificationSettings = (
  value: Partial<NotificationSettingsPreferences> = {},
) => mergeBooleans(DEFAULT_NOTIFICATION_SETTINGS, value);

export const normalizePdfExportSettings = (
  value: Partial<PdfExportSettingsPreferences> = {},
) => mergeBooleans(DEFAULT_PDF_EXPORT_SETTINGS, value);

export const loadNotificationSettingsPreferences = async () =>
  normalizeNotificationSettings(
    safeParse<NotificationSettingsPreferences>(
      await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY),
      DEFAULT_NOTIFICATION_SETTINGS,
    ),
  );

export const saveNotificationSettingsPreferences = async (
  preferences: Partial<NotificationSettingsPreferences>,
) => {
  const next = normalizeNotificationSettings(preferences);
  await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(next));
  return next;
};

export const loadPdfExportSettingsPreferences = async () =>
  normalizePdfExportSettings(
    safeParse<PdfExportSettingsPreferences>(
      await AsyncStorage.getItem(PDF_EXPORT_SETTINGS_KEY),
      DEFAULT_PDF_EXPORT_SETTINGS,
    ),
  );

export const savePdfExportSettingsPreferences = async (
  preferences: Partial<PdfExportSettingsPreferences>,
) => {
  const next = normalizePdfExportSettings(preferences);
  await AsyncStorage.setItem(PDF_EXPORT_SETTINGS_KEY, JSON.stringify(next));
  return next;
};
