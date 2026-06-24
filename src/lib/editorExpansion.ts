export interface EditorExpansionState {
  header: boolean
  sections: Record<string, boolean>
  subSections: Record<string, boolean>
  savedSubSections: Record<string, boolean>
}

export function createDefaultExpansionState(): EditorExpansionState {
  return {
    header: false,
    sections: {},
    subSections: {},
    savedSubSections: {},
  }
}

export function isExpanded(map: Record<string, boolean>, id: string): boolean {
  return map[id] ?? false
}

export function toggleExpanded(
  state: EditorExpansionState,
  scope: keyof Omit<EditorExpansionState, 'header'>,
  id: string,
): EditorExpansionState {
  const current = isExpanded(state[scope], id)
  return {
    ...state,
    [scope]: {
      ...state[scope],
      [id]: !current,
    },
  }
}

export function toggleHeaderExpanded(state: EditorExpansionState): EditorExpansionState {
  return {
    ...state,
    header: !state.header,
  }
}
