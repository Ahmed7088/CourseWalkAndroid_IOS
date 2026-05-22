import { generatePDF } from 'react-native-html-to-pdf';
import Share from 'react-native-share';

import { getUser, logoBase64 } from './constants';
import type { DashboardCourse } from './courseDashboard';
import { normalizeCourseMapObstacles } from './courseMap';
import {
  getMediaAnnotationLayer,
  getMediaAnnotationLayersForCourse,
  type MediaAnnotationStore,
} from './mediaAnnotations';
import {
  buildPremiumCoursePdfHtml,
  type PremiumPdfCourse,
} from './premiumPdfExport';
import {
  loadPdfExportSettingsPreferences,
  type PdfExportSettingsPreferences,
} from './settingsPreferences';
import {
  getTrainingDiaryAttemptsForCourse,
  type TrainingDiaryStore,
} from './trainingDiary';

export type CoursePdfExportInput = {
  course: DashboardCourse & {
    timeAllowed?: string;
    [key: string]: unknown;
  };
  preparedBy?: string;
  mediaAnnotationStore?: MediaAnnotationStore;
  trainingDiaryStore?: TrainingDiaryStore;
  pdfPreferences?: PdfExportSettingsPreferences;
  directory?: string;
};

export type CoursePdfExportResult = {
  filePath: string;
  fileName: string;
};

const VIDEO_EXTENSION_PATTERN = /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v)(\?.*)?$/i;

export const getSafeCoursePdfName = (course?: Pick<PremiumPdfCourse, 'name'>) => {
  const sanitized = (course?.name || 'Course')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 32);

  return sanitized || 'Course';
};

export const getCurrentPdfPreparedBy = async () => {
  const user: any = await getUser();
  return `${user?.firstname || ''} ${user?.lastname || ''}`.trim() || 'Course Walk';
};

export const getCoursePdfFileUrl = (filePath: string) => {
  if (/^(file|content):\/\//i.test(filePath)) return filePath;
  return `file://${filePath}`;
};

export const openExportedCoursePdf = async ({ filePath, fileName }: CoursePdfExportResult) => {
  await Share.open({
    title: fileName,
    url: getCoursePdfFileUrl(filePath),
    type: 'application/pdf',
    failOnCancel: false,
    showAppsToView: true,
  });
};

export const exportPremiumCoursePdf = async ({
  course,
  preparedBy,
  mediaAnnotationStore = {},
  trainingDiaryStore = {},
  pdfPreferences,
  directory = 'Downloads',
}: CoursePdfExportInput): Promise<CoursePdfExportResult> => {
  const preferences = pdfPreferences || await loadPdfExportSettingsPreferences();
  const mediaUri = course?.courseImage || '';
  const isMediaVideo = VIDEO_EXTENSION_PATTERN.test(mediaUri);
  const mediaAnnotationLayers = getMediaAnnotationLayersForCourse(course, mediaAnnotationStore);
  const imageAnnotationLayer = getMediaAnnotationLayer(
    course,
    { mediaUri, mediaType: 'image' },
    mediaAnnotationStore,
  );
  const trainingDiaryAttempts = getTrainingDiaryAttemptsForCourse(course, trainingDiaryStore);
  const mapObstacles = normalizeCourseMapObstacles((course?.obstacles || []) as any);
  const fileName = getSafeCoursePdfName(course);

  const html = buildPremiumCoursePdfHtml({
    course: course as PremiumPdfCourse,
    logoBase64,
    preparedBy: preparedBy || (await getCurrentPdfPreparedBy()),
    mediaUri,
    mediaType: isMediaVideo ? 'video' : mediaUri ? 'image' : 'none',
    imageAnnotationMarks: preferences.includeMediaAnnotations ? imageAnnotationLayer?.marks || [] : [],
    mediaAnnotationLayers: preferences.includeMediaAnnotations ? mediaAnnotationLayers : [],
    mapObstacles: preferences.includeCourseMap ? mapObstacles : [],
    coachComments: preferences.includeCoachComments ? course?.reviewComments || [] : [],
    trainingDiaryAttempts: preferences.includeTrainingDiary ? trainingDiaryAttempts : [],
    includeQrCode: preferences.includeQrCode,
    includeSignatureBlock: preferences.includeSignatureBlock,
  });

  const result = await generatePDF({
    html,
    fileName,
    base64: false,
    directory,
  });

  if (!result?.filePath) {
    throw new Error('Failed to export PDF.');
  }

  return {
    filePath: result.filePath,
    fileName: `${fileName}.pdf`,
  };
};
