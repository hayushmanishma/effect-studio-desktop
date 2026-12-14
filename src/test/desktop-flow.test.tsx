import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { VanishWorkspace } from '@/components/vanish-workspace';
import type { EngineEvent, DesktopCommand } from '@/lib/desktop';
vi.mock('@/components/sample-preview', () => ({ SamplePreview: () => null }));
afterEach(() => { cleanup(); delete window.vanishcam; localStorage.clear(); });
function bridge() {
  let listener: ((event: EngineEvent) => void) | undefined;
  const command = vi.fn(async (_value: DesktopCommand) => ({ ok: true }));
  window.vanishcam = { command, subscribe: (callback) => { listener = callback; return () => {}; }, window: () => {}, openExternal: () => {} };
  return { command, emit: (event: EngineEvent) => listener?.(event) };
}
test('Connect before Start Camera starts camera and requests virtual output in order', async () => {
  const api = bridge(); render(<VanishWorkspace />);
  fireEvent.click(screen.getByRole('button', { name: /^Connect$/ }));
  await waitFor(() => expect(api.command).toHaveBeenCalledTimes(2));
  expect(api.command.mock.calls[0]?.[0].action).toBe('start');
  expect(api.command.mock.calls[1]?.[0]).toEqual({ action: 'virtual', enabled: true });
});
test('Connect after Start Camera does not start a second camera', async () => {
  const api = bridge(); render(<VanishWorkspace />);
  fireEvent.click(screen.getByRole('button', { name: /^Start Camera$/ }));
  await waitFor(() => expect(api.command).toHaveBeenCalledTimes(1));
  act(() => api.emit({ type: 'status', phase: 'live' }));
  await waitFor(() => expect(screen.getByRole('button', { name: /^Connect$/ })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: /^Connect$/ }));
  await waitFor(() => expect(api.command).toHaveBeenCalledTimes(2));
  expect(api.command.mock.calls[1]?.[0]).toEqual({ action: 'virtual', enabled: true });
});
test('An import failure remains visible after the worker stops', async () => {
  const api=bridge(); render(<VanishWorkspace />);
  act(() => { api.emit({ type: 'error', message: 'ImportError: cannot import vision' }); api.emit({ type: 'stopped' }); });
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('ImportError: cannot import vision'));
});

test('Carousel arrows follow the filtered effects and wrap at the end', () => {
  render(<VanishWorkspace />);
  fireEvent.change(screen.getByRole('textbox', { name: 'Search effects' }), { target: { value: 'goku' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next effect' }));
  expect(screen.getByRole('heading', { name: /^Goku$/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Previous effect' }));
  expect(screen.getByRole('heading', { name: /^Goku$/ })).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: 'Search effects' }), { target: { value: 'no-such-effect' } });
  expect(screen.getByRole('button', { name: 'Next effect' })).toBeDisabled();
});

test('Quick reaction time is sent to the camera while presentation choices do not change commands', async () => {
  const api = bridge(); render(<VanishWorkspace />);
  fireEvent.click(screen.getByRole('button', { name: 'Select Goku' }));
  fireEvent.change(screen.getByLabelText('Reaction time'), { target: { value: '0.5' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Theme' }), { target: { value: 'light' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Card shape' }), { target: { value: 'soft' } });
  expect(api.command).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /^Start Camera$/ }));
  await waitFor(() => expect(api.command).toHaveBeenCalledTimes(1));
  expect(api.command.mock.calls[0]?.[0]).toMatchObject({ action: 'start', effect: 'goku', settings: { hold: 0.5 } });
});

test('Sample autoplay can be paused and stays paused when switching effects', async () => {
  render(<VanishWorkspace />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Pause preview' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Pause preview' }));
  fireEvent.click(screen.getByRole('button', { name: 'Next effect' }));
  expect(screen.getByRole('button', { name: 'Play preview' })).toBeEnabled();
});
