import { useEffect } from "react";

// Sets the browser tab title, e.g. "Decks · Copycat". Each page has its
// own title so screen readers and the tab list say where you are (WCAG 2.4.2).
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Copycat` : "Copycat";
  }, [title]);
}
