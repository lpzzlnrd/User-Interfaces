"use client";

import { useCallback, useReducer } from "react";
import { sameColors } from "@/lib/palettes";
import type { ThemeColors } from "@/lib/theme";

const HISTORY_LIMIT = 40;
// Cambios seguidos del mismo control (por ejemplo, arrastrar en el selector) cuentan como uno.
const GROUP_WINDOW_MS = 1200;

type State = {
  draft: ThemeColors;
  past: ThemeColors[];
  group: { key: string; at: number } | null;
};

type Action =
  | { type: "apply"; colors: Partial<ThemeColors>; group?: string; at: number }
  | { type: "undo" }
  | { type: "reset"; colors: ThemeColors };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "apply": {
      const next = { ...state.draft, ...action.colors };
      if (sameColors(next, state.draft)) return state;
      const grouped =
        action.group !== undefined &&
        state.group?.key === action.group &&
        action.at - state.group.at < GROUP_WINDOW_MS;
      return {
        draft: next,
        past: grouped ? state.past : [...state.past, state.draft].slice(-HISTORY_LIMIT),
        group: action.group ? { key: action.group, at: action.at } : null,
      };
    }
    case "undo": {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return { draft: previous, past: state.past.slice(0, -1), group: null };
    }
    case "reset":
      return { draft: action.colors, past: [], group: null };
  }
}

/** Borrador de colores con historial para deshacer. */
export function useColorDraft(initial: ThemeColors) {
  const [state, dispatch] = useReducer(reducer, { draft: initial, past: [], group: null });

  const apply = useCallback(
    (colors: Partial<ThemeColors>, group?: string) =>
      dispatch({ type: "apply", colors, group, at: Date.now() }),
    [],
  );
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const reset = useCallback((colors: ThemeColors) => dispatch({ type: "reset", colors }), []);

  return { draft: state.draft, canUndo: state.past.length > 0, apply, undo, reset };
}

export type ColorDraft = ReturnType<typeof useColorDraft>;
