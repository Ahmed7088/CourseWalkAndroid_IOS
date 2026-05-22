import Share from 'react-native-share';

import {
  getCoursePdfFileUrl,
  openExportedCoursePdf,
} from '../app/utils/coursePdfExport';

describe('course PDF export helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('normalizes exported PDF paths into file URLs', () => {
    expect(getCoursePdfFileUrl('/storage/emulated/0/Download/Course.pdf')).toBe(
      'file:///storage/emulated/0/Download/Course.pdf',
    );
    expect(getCoursePdfFileUrl('file:///storage/emulated/0/Download/Course.pdf')).toBe(
      'file:///storage/emulated/0/Download/Course.pdf',
    );
    expect(getCoursePdfFileUrl('content://coursewalk/Course.pdf')).toBe(
      'content://coursewalk/Course.pdf',
    );
  });

  it('opens the exported PDF with a viewer-capable Android intent sheet', async () => {
    await openExportedCoursePdf({
      fileName: 'Course.pdf',
      filePath: '/storage/emulated/0/Download/Course.pdf',
    });

    expect(Share.open).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Course.pdf',
        url: 'file:///storage/emulated/0/Download/Course.pdf',
        type: 'application/pdf',
        failOnCancel: false,
        showAppsToView: true,
      }),
    );
  });
});
