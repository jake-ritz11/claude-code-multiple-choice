/** What an option shows when it is focused or compared. */
export type Preview = {
  /** `markdown` styled text, `code` highlighted source, `diff` a unified diff, `svg` a drawing (animation runs). */
  kind: 'markdown' | 'code' | 'diff' | 'svg'
  source: string
  /** The code's language, for `code` and `diff`. */
  language?: string
}

export type AskOption = {
  label: string
  description?: string
  preview?: Preview
  isRecommended?: boolean
}

export type AskQuestion = {
  question: string
  header?: string
  isMultiSelect?: boolean
  options: AskOption[]
}

/** The question on screen, one at a time. */
export type Pending = {
  id: string
  context?: string
  questions: AskQuestion[]
  step: number
  /** Focused option per question. */
  focus: number[]
  /** Chosen labels, or typed text, per question. */
  picks: string[][]
  notes: string[]
  isComparing: boolean
}

declare module 'claude-code' {
  interface PluginState {
    'rich-ask': { pending: Shaped<Pending | null> }
  }
}
