export function throttle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  intervalMs: number,
): (...args: Args) => void {
  let lastCall = 0;
  let pendingArgs: Args | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    lastCall = Date.now();
    timer = undefined;
    if (pendingArgs) {
      const args = pendingArgs;
      pendingArgs = null;
      fn(...args);
    }
  };

  return (...args: Args) => {
    const now = Date.now();
    const elapsed = now - lastCall;
    if (elapsed >= intervalMs) {
      lastCall = now;
      fn(...args);
    } else {
      pendingArgs = args;
      if (!timer) {
        timer = setTimeout(flush, intervalMs - elapsed);
      }
    }
  };
}
