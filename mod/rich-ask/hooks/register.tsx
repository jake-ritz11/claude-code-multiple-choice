import { atom, read, update } from 'claude-code'
import type { ElementTable, EngineInterface, Register, RenderNode } from 'claude-code'

import type { AskOption, AskQuestion, Pending, Preview } from '../types'

const PLUGIN = 'rich-ask'
const PANE = 'rich-ask'
const TOOL = 'ask'
// Bump the tag when Pending's fields change: it declines what an older copy stored.
const pending = atom({ plugin: 'rich-ask', key: 'pending' } as const, null, {
  shape: 'pending-1',
})

// One waiting call per tool_use_id; the tool's own body has no time budget.
const waiting = new Map<string, (answer: string[][] | null) => void>()

const DESCRIPTION = [
  'Ask the user one to four questions and wait for the answers.',
  'Use it in place of AskUserQuestion whenever a choice needs the user.',
  'Each option may carry a preview that shows the difference the choice makes:',
  '`diff` (a unified diff of the change), `code`, `markdown`, or `svg` (a drawing; SMIL or CSS animation runs, so motion can be shown).',
  'Put what the user needs to decide in `context` (markdown): it stays on screen beside the options.',
  'Up to 8 options; the user can always answer in their own words.',
].join(' ')

const PREVIEW_SCHEMA = {
  type: 'object',
  properties: {
    kind: { enum: ['markdown', 'code', 'diff', 'svg'] },
    source: { type: 'string' },
    language: { type: 'string' },
  },
  required: ['kind', 'source'],
}

const INPUT_SCHEMA = {
  type: 'object',
  properties: {
    context: { type: 'string', description: 'Markdown shown above the questions.' },
    questions: {
      type: 'array',
      minItems: 1,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          header: { type: 'string', description: 'A chip, 16 characters at most.' },
          isMultiSelect: { type: 'boolean' },
          options: {
            type: 'array',
            minItems: 2,
            maxItems: 8,
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                description: { type: 'string' },
                isRecommended: { type: 'boolean' },
                preview: PREVIEW_SCHEMA,
              },
              required: ['label'],
            },
          },
        },
        required: ['question', 'options'],
      },
    },
  },
  required: ['questions'],
}

const GUIDANCE = [
  'The user has the rich-ask picker. When you would call AskUserQuestion, call the `ask` tool instead.',
  'For every option whose effect can be shown, add a preview: a `diff` for code or wording changes, an `svg` for visual or motion choices, `markdown` for anything else.',
  'Keep labels to a few words; put the reasoning in `context`, not in a message before the call.',
].join(' ')

type Answers = string[][]

function isOurTool(name: string): boolean {
  return name === TOOL || name === `mcp__${PLUGIN}__${TOOL}`
}

function format(questions: AskQuestion[], answers: Answers, notes: string[]): string {
  return questions
    .map((q, i) => {
      const note = notes[i] ? ` (note: ${notes[i]})` : ''
      return `${q.question} → ${answers[i]?.join(', ') || '(no answer)'}${note}`
    })
    .join('\n')
}

type Dollar = EngineInterface

async function answerStep($: Dollar, text: string): Promise<void> {
  const p = await update($, pending, v =>
    v === null
      ? v
      : {
          ...v,
          picks: v.picks.map((one, i) => (i === v.step ? [text] : one)),
          step: v.step + 1,
        },
  )
  await finishIfDone($, p)
}

async function finishIfDone($: Dollar, p: Pending | null): Promise<void> {
  if (p !== null && p.step >= p.questions.length) {
    await settle($, p.id, p.picks)
  }
}

// Resolves the waiting call, then closes the pane that holds the wait open.
async function settle($: Dollar, id: string, answers: Answers | null): Promise<void> {
  waiting.get(id)?.(answers)
  await $.ui.close({ id: PANE })
}

async function pick($: Dollar, label: string): Promise<void> {
  const p = await update($, pending, v => {
    if (v === null) {
      return v
    }
    const q = v.questions[v.step]
    if (q?.isMultiSelect) {
      const had = v.picks[v.step] ?? []
      const now = had.includes(label) ? had.filter(l => l !== label) : [...had, label]
      return { ...v, picks: v.picks.map((one, i) => (i === v.step ? now : one)) }
    }
    return {
      ...v,
      picks: v.picks.map((one, i) => (i === v.step ? [label] : one)),
      step: v.step + 1,
    }
  })
  await finishIfDone($, p)
}

async function confirmMulti($: Dollar): Promise<void> {
  const p = await update($, pending, v => (v === null ? v : { ...v, step: v.step + 1 }))
  await finishIfDone($, p)
}

// Drawing ------------------------------------------------------------------

type Els = ElementTable

function previewOf(els: Els, opt: AskOption, key: string): RenderNode | null {
  const pv: Preview | undefined = opt.preview
  if (pv === undefined) {
    return opt.description ? <els.Text dimColor>{opt.description}</els.Text> : null
  }
  if (pv.kind === 'diff') {
    return <els.Code key={key} source={pv.source} language={pv.language} format="diff" />
  }
  if (pv.kind === 'code') {
    return <els.Code key={key} source={pv.source} language={pv.language} />
  }
  if (pv.kind === 'svg') {
    if ('Svg' in els) {
      const { Svg } = els as ElementTable<'desktop'>
      return <Svg source={pv.source} alt={`${opt.label}: drawing`} isInteractive />
    }
    return <els.Text dimColor>{opt.description ?? '(drawing shows on desktop and phone)'}</els.Text>
  }
  return <els.Markdown key={key} text={pv.source} />
}

function chip(els: Els, p: Pending): RenderNode {
  const q = p.questions[p.step]
  const of = p.questions.length > 1 ? `  ${p.step + 1} of ${p.questions.length}` : ''
  return (
    <els.Text dimColor>
      {q?.header ?? 'Question'}
      {of}
    </els.Text>
  )
}


export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.tool.register({
      name: TOOL,
      title: 'Ask',
      description: DESCRIPTION,
      inputSchema: INPUT_SCHEMA,
      isDeferred: false,
      isReadOnly: true,
    })

    return next(e)
  })

  // The built-in picker goes away so Claude reaches for this one.
  on('tool.list', async ($, e, next) => {
    const listed = await next(e)

    return listed.value === undefined
      ? listed
      : { value: listed.value.filter(t => t.name !== 'AskUserQuestion') }
  }).catch(($, e, next) => next(e))

  on('prompt.compose', async ($, e, next) => {
    const composed = await next(e)

    return {
      sections: [...composed.sections, { id: 'rich-ask', text: GUIDANCE, scope: 'session' }],
    }
  })

  on('tool.run', { tool: 'mcp__rich-ask__ask' }, async ($, e, next) => {
    const signal = next.signal
    // The tool's arguments sit beside `tool` and `tool_use_id` on the event.
    const input = e as unknown as { context?: string; questions: AskQuestion[] }
    const id = e.tool_use_id
    const questions = input.questions
    await update($, pending, () => ({
      id,
      context: input.context,
      questions,
      step: 0,
      focus: questions.map(q => Math.max(0, q.options.findIndex(o => o.isRecommended))),
      picks: questions.map(() => []),
      notes: questions.map(() => ''),
      isComparing: false,
    }))

    let answers: Answers | null | undefined
    const answered = new Promise<Answers | null>(resolve => {
      waiting.set(id, resolve)
      signal?.addEventListener('abort', () => resolve(null))
    })
    void answered.then(v => {
      answers = v
    })
    // The hook's own clock runs while it waits on a plain promise, and stops while a
    // `$` call is in flight. A pane opened with `wait` is the one call that waits as
    // long as the person takes, so a small widget pane holds the wait; an answer
    // from the chat cards closes it. A person who closes it gets it back.
    while (answers === undefined && signal?.aborted !== true) {
      const opened = await $.ui.open({
        id: PANE,
        title: questions[0]?.header ?? 'Question',
        placement: 'widget',
        wait: true,
      })
      if (!opened.isPlaced) {
        answers = await answered
      }
    }
    waiting.delete(id)
    const last = await read($, pending)
    await update($, pending, () => null)
    await $.ui.close({ id: PANE })

    if (answers === null || answers === undefined) {
      return { isError: true, result: 'The user dismissed the question.' }
    }
    const text = format(questions, answers, last?.notes ?? [])

    return {
      result: text,
      content: [{ type: 'text', text }],
    }
  }).catch(($, e, next) => ({
    isError: true as const,
    result: `The question picker failed (${next.error.kind}): ${next.error.message ?? 'no message'}`,
  }))

  // While a question waits, a prompt typed below is the answer in your own words.
  on('prompt.submit', async ($, e, next) => {
    const p = await read($, pending)
    if (p === null || e.text.trim() === '') {
      return next(e)
    }
    await answerStep($, e.text.trim())

    return { drop: 'Sent as your answer to the question.' }
  }).catch(($, e, next) => (next.called ? { drop: 'Sent as your answer to the question.' } : next(e)))

  // B: the docked pane. List on the left, the focused preview on the right;
  // Compare puts every preview side by side.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button, Input, Markdown } = els
    const p = await read($, pending)
    if (p === null || p.step >= p.questions.length) {
      return <Text dimColor>No question waiting.</Text>
    }
    const q = p.questions[p.step]!
    const focus = p.focus[p.step] ?? 0
    const chosen = p.picks[p.step] ?? []
    const setFocus = (i: number) =>
      update($, pending, v =>
        v === null ? v : { ...v, focus: v.focus.map((f, s) => (s === v.step ? i : f)) },
      )

    const list = (
      <Box flexDirection="column" gap={1} width={p.isComparing ? '100%' : '40%'}>
        {q.options.map((o, i) => (
          <Button
            key={`opt-${i}`}
            plain
            hotkey={String(i + 1)}
            onPress={() => (i === focus ? pick($, o.label) : setFocus(i))}
          >
            <Text bold={i === focus}>
              {chosen.includes(o.label) ? '✓ ' : ''}
              {o.label}
              {o.isRecommended ? ' (Recommended)' : ''}
            </Text>
            {o.description ? <Text dimColor> {o.description}</Text> : null}
          </Button>
        ))}
      </Box>
    )

    const compare = (
      <Box flexDirection="row" gap={2} flexWrap="wrap">
        {q.options.map((o, i) => (
          <Box key={`cmp-${i}`} flexDirection="column" borderStyle="round" padding={1} minWidth={24}>
            <Text bold>{o.label}</Text>
            {previewOf(els, o, `cmp-pv-${i}`)}
            <Button key={`cmp-pick-${i}`} onPress={() => pick($, o.label)}>
              Pick
            </Button>
          </Box>
        ))}
      </Box>
    )

    const focused = q.options[focus]
    return (
      <Box flexDirection="column" gap={1}>
        {chip(els, p)}
        {p.context ? <Markdown key="ctx" text={p.context} /> : null}
        <Markdown key="q" text={`**${q.question}**`} />
        {p.isComparing ? (
          compare
        ) : (
          <Box flexDirection="row" gap={2}>
            {list}
            <Box flexDirection="column" flexGrow={1} borderStyle="round" padding={1}>
              <Text bold>{focused?.label}</Text>
              {focused ? previewOf(els, focused, 'focus-pv') : null}
              <Button key="pick-focused" variant="primary" onPress={() => focused && pick($, focused.label)}>
                {q.isMultiSelect ? 'Toggle' : 'Pick'}
              </Button>
            </Box>
          </Box>
        )}
        <Box flexDirection="row" gap={2}>
          <Button
            key="compare"
            hotkey="c"
            onPress={() => update($, pending, v => (v === null ? v : { ...v, isComparing: !v.isComparing }))}
          >
            {p.isComparing ? 'One at a time' : 'Compare all'}
          </Button>
          {q.isMultiSelect ? (
            <Button key="done" variant="primary" onPress={() => confirmMulti($)}>
              Done
            </Button>
          ) : null}
          <Button key="skip" role="dismiss" onPress={() => settle($, p.id, null)}>
            Skip
          </Button>
        </Box>
        <Input
          key="note"
          label="Note on this question"
          placeholder="Optional"
          value={p.notes[p.step] ?? ''}
          onSubmit={v =>
            update($, pending, x =>
              x === null ? x : { ...x, notes: x.notes.map((n, s) => (s === x.step ? v : n)) },
            )
          }
        />
        <Input key="other" label="Or answer in your own words" onSubmit={v => v.trim() && answerStep($, v.trim())} />
      </Box>
    )
  })

  // The question lives in the chat, under the tool's row: cards side by side, stacked
  // on the phone so the context above keeps scrolling. Where a pane docks, a button
  // opens the same question beside the chat for one-at-a-time focus.
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    if (!isOurTool(e.props.tool)) {
      return next(e)
    }
    const els = $.ui.resolve(e)
    const { Box, Text, Button, Markdown } = els
    const row = await next(e)
    const p = await read($, pending)
    const isMine = p !== null && p.id === e.props.tool_use_id && e.props.isRunning

    if (!isMine) {
      return row
    }
    const q = p.questions[p.step]
    if (q === undefined) {
      return row
    }
    const isPhone = e.surface === 'mobile'
    const chosen = p.picks[p.step] ?? []
    return (
      <Box flexDirection="column" gap={1} borderStyle="round" padding={1}>
        {row}
        {chip(els, p)}
        {p.context ? <Markdown key="ctx" text={p.context} /> : null}
        <Markdown key="q" text={`**${q.question}**`} />
        <Box flexDirection={isPhone ? 'column' : 'row'} gap={1} flexWrap="wrap">
          {q.options.map((o, i) => (
            <Box key={`card-${i}`} flexDirection="column" borderStyle="round" padding={1} minWidth={isPhone ? undefined : 24}>
              <Text bold>
                {chosen.includes(o.label) ? '✓ ' : ''}
                {o.label}
                {o.isRecommended ? ' (Recommended)' : ''}
              </Text>
              {previewOf(els, o, `card-pv-${i}`)}
              <Button key={`card-pick-${i}`} hotkey={String(i + 1)} onPress={() => pick($, o.label)}>
                {q.isMultiSelect ? 'Toggle' : 'Pick'}
              </Button>
            </Box>
          ))}
        </Box>
        {q.isMultiSelect ? (
          <Button key="done" variant="primary" onPress={() => confirmMulti($)}>
            Done
          </Button>
        ) : null}
        <Box flexDirection="row" gap={2}>
          {e.viewport?.isFullscreen === true ? (
            <Button
              key="open-pane"
              onPress={() => $.ui.open({ id: PANE, title: q.header ?? 'Question', focus: true })}
            >
              Open beside chat
            </Button>
          ) : null}
          <Text dimColor>Or type your own answer in the prompt.</Text>
        </Box>
      </Box>
    )
  })
}
