"use client";

import { useEffect } from "react";
import { playTick } from "@/lib/tick-sound";

const SELECTION_SELECTOR = [
  '[role="radio"]',
  '[role="option"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="menuitemradio"]',
  "[aria-pressed]",
].join(", ");

export function SelectionSound() {
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(SELECTION_SELECTOR)) playTick();
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  return null;
}
