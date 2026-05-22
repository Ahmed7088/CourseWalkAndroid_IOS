import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Image, Text } from 'react-native';

import AnnotatedCourseMedia from '../app/components/AnnotatedCourseMedia';
import Cards from '../app/components/Card';
import type { MediaAnnotationLayer } from '../app/utils/mediaAnnotations';

jest.mock('react-native-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  return React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ seek: jest.fn() }));
    return React.createElement(View, { ...props, testID: 'mock-video' });
  });
});

describe('media annotation components', () => {
  const imageLayer: MediaAnnotationLayer = {
    id: 'layer-1',
    target: {
      courseId: 'course-1',
      mediaUri: 'file://course.jpg',
      mediaType: 'image',
    },
    marks: [
      {
        id: 'mark-1',
        tool: 'number',
        x: 25,
        y: 35,
        color: '#F7B84B',
        label: '1',
        createdAt: '2026-05-20T10:00:00.000Z',
        updatedAt: '2026-05-20T10:00:00.000Z',
      },
    ],
    createdAt: '2026-05-20T10:00:00.000Z',
    updatedAt: '2026-05-20T10:00:00.000Z',
  };

  const videoLayer: MediaAnnotationLayer = {
    id: 'layer-2',
    target: {
      courseId: 'course-1',
      mediaUri: 'file://course.mp4',
      mediaType: 'video',
      videoTimestampSeconds: 14,
    },
    marks: [
      {
        id: 'mark-2',
        tool: 'circle',
        x: 50,
        y: 50,
        width: 20,
        height: 20,
        color: '#61A5C2',
        createdAt: '2026-05-20T10:00:00.000Z',
        updatedAt: '2026-05-20T10:00:00.000Z',
      },
    ],
    createdAt: '2026-05-20T10:00:00.000Z',
    updatedAt: '2026-05-20T10:00:00.000Z',
  };

  const render = async (element: React.ReactElement) => {
    let renderer: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(element);
    });
    return renderer!;
  };

  beforeEach(() => {
    jest.spyOn(Image, 'getSize').mockImplementation((_uri, success: any) => {
      success(1200, 800);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders image annotations and opens the editor CTA', async () => {
    const onAnnotate = jest.fn();
    const renderer = await render(
      <AnnotatedCourseMedia
        mediaUri="file://course.jpg"
        mediaType="image"
        layers={[imageLayer]}
        editable
        onAnnotate={onAnnotate}
      />,
    );

    expect(renderer.root.findByProps({ testID: 'media-annotation-overlay' })).toBeTruthy();
    const text = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(text.replace(/\s+/g, ' ')).toContain('1 annotation');

    act(() => {
      renderer.root.findByProps({ testID: 'media-annotation-open-editor' }).props.onPress();
    });

    expect(onAnnotate).toHaveBeenCalledWith(0);
  });

  it('renders video timestamp chips for annotated stills', async () => {
    const onAnnotate = jest.fn();
    const renderer = await render(
      <AnnotatedCourseMedia
        mediaUri="file://course.mp4"
        mediaType="video"
        layers={[videoLayer]}
        editable
        onAnnotate={onAnnotate}
      />,
    );

    const text = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(text).toContain('0:14');
  });

  it('shows course image thumbnails and annotation badges on dashboard cards', async () => {
    const onExport = jest.fn();
    const renderer = await render(
      <Cards
        navigation={{ navigate: jest.fn() }}
        item={{
          _id: 'course-1',
          name: 'Annotated Course',
          courseDesigner: 'Coach',
          userId: 'user-1',
          courseImage: 'file://course.jpg',
          date: '2026-06-01',
          obstacles: [] as any,
          timeAllowed: '80',
          venue: 'Arena',
        }}
        annotationLayers={[imageLayer]}
        onExport={onExport as any}
      />,
    );

    const text = renderer.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(text).toContain('Annotated Course');
    expect(text).toContain('1');
    expect(renderer.root.findByProps({ testID: 'media-annotation-overlay' })).toBeTruthy();

    act(() => {
      renderer.root.findByProps({ testID: 'course-export-course-1' }).props.onPress();
    });

    expect(onExport).toHaveBeenCalledWith(expect.objectContaining({ _id: 'course-1' }));
  });
});
