import { useEffect, useRef } from "react";

// When `key` changes (a new route, or a new game phase), move keyboard
// focus to the new screen's <h1>. Without this, focus stays on a button
// that no longer exists and falls to <body>: screen readers say nothing
// and Tab starts again from the top of the page.
// skipFirst: don't move focus for the first key (a fresh page load should
// start at the top, as usual, so the "Skip to content" link comes first).
export function useFocusHeading(key: string, skipFirst = true) {
  // The key we last moved focus for. It's only updated once focus has
  // really moved, so React StrictMode running effects twice is harmless.
  const done = useRef<string | null>(skipFirst ? key : null);

  useEffect(() => {
    if (done.current === key) return;
    // Wait a frame so the new screen has rendered.
    const id = requestAnimationFrame(() => {
      done.current = key;
      const target = document.querySelector<HTMLElement>("main h1") ?? document.querySelector<HTMLElement>("main");
      if (!target) return;
      target.tabIndex = -1; // focusable by script, not added to the Tab order
      target.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [key]);
}
