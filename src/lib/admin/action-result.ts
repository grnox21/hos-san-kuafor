/**
 * Every admin server action returns this shape (spec §5.3) so the UI can
 * render one consistent success/error affordance everywhere instead of each
 * page inventing its own.
 */
export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; message: string };

export function ok<T>(data?: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(message: string): ActionResult<never> {
  return { ok: false, message };
}
