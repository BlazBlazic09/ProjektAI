import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { ErrorBanner } from '../src/components/lifeos/ErrorBanner';

describe('<ErrorBanner />', () => {
  test('prikaže sporočilo o napaki in sproži ponovni poskus ter zaprtje', async () => {
    const onRetry = jest.fn();
    const onDismiss = jest.fn();

    const { getByText } = await render(
      <ErrorBanner
        message="Ni internetne povezave."
        onRetry={onRetry}
        onDismiss={onDismiss}
      />
    );

    expect(getByText('Ni internetne povezave.')).toBeTruthy();

    await fireEvent.press(getByText('Poskusi znova'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText('Zapri'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
