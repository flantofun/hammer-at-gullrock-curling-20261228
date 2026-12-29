// Keyboard and mouse, translated into game intentions. The main loop owns
// what each intention means in the current phase; this file only listens.

export function attachInput(canvas, handlers) {
  const keys = new Set();

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!e.repeat) handlers.keyDown(code);
    keys.add(code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    handlers.keyUp(e.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    handlers.blur();
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    handlers.mouseMove(
      ((e.clientX - rect.left) / rect.width) * 1280,
      ((e.clientY - rect.top) / rect.height) * 800,
    );
  });
  canvas.addEventListener('mousedown', (e) => {
    e.preventDefault();
    handlers.mouseDown();
  });
  window.addEventListener('mouseup', () => handlers.mouseUp());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    handlers.wheel(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });

  // Touch: drag aims, release delivers, press-and-hold sweeps.
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    handlers.mouseMove(
      ((t.clientX - rect.left) / rect.width) * 1280,
      ((t.clientY - rect.top) / rect.height) * 800,
    );
    handlers.mouseDown();
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    handlers.mouseMove(
      ((t.clientX - rect.left) / rect.width) * 1280,
      ((t.clientY - rect.top) / rect.height) * 800,
    );
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    handlers.mouseUp();
  }, { passive: false });

  return { keys };
}
