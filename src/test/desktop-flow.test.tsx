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
