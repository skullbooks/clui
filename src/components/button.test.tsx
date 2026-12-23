import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import Button from './button';

test('reacts without a click event, which browsers do not send while another finger is down', () => {
  const onPress = vi.fn();
  render(<Button onPress={onPress}>ON</Button>);
  const button = screen.getByRole('button');

  fireEvent.pointerDown(button, { pointerId: 2, button: 0 });
  fireEvent.pointerUp(button, { pointerId: 2 });
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('does nothing when the finger leaves the button', () => {
  const onPress = vi.fn();
  render(<Button onPress={onPress}>ON</Button>);
  const button = screen.getByRole('button');

  fireEvent.pointerDown(button, { pointerId: 1, button: 0 });
  fireEvent.pointerUp(button, { pointerId: 1, clientX: 0, clientY: 200 });
  expect(onPress).not.toHaveBeenCalled();
});

test('reacts once to a mouse click and to the keyboard', async () => {
  const onPress = vi.fn();
  render(<Button onPress={onPress}>ON</Button>);

  await userEvent.click(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
  await userEvent.keyboard('{Enter}');
  expect(onPress).toHaveBeenCalledTimes(2);
});
