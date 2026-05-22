import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import TabNotificationBadge from '../app/components/TabNotificationBadge';

describe('TabNotificationBadge', () => {
  it('renders unread count and hides when cleared', () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<TabNotificationBadge count={3} />);
    });

    expect(renderer.root.findByProps({ testID: 'tab-notification-badge' })).toBeTruthy();
    expect(renderer.root.findByType(Text).props.children).toBe(3);

    act(() => {
      renderer.update(<TabNotificationBadge count={0} />);
    });
    expect(renderer.toJSON()).toBeNull();
  });

  it('caps large unread counts', () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(<TabNotificationBadge count={120} />);
    });

    expect(renderer.root.findByType(Text).props.children).toBe('99+');
  });
});
