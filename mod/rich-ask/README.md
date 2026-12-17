# rich-ask

A Claude Code mod that replaces the built-in multiple-choice picker (AskUserQuestion) with one
that shows the difference each choice makes.

- An `ask` tool: 1-4 questions, 2-8 options, an optional `context` (Markdown) that stays on
  screen, and a preview per option: `diff`, `code`, `markdown` or `svg` (animation runs).
- The question draws in the chat, under the tool's row: option cards side by side (stacked on
  the phone, so the context above keeps scrolling). Where a pane can dock, **Open beside chat**
  shows the same question in a pane with the focused option's preview and **Compare all**. A
  typed prompt is taken as your own answer.
- Hides AskUserQuestion and adds a system-prompt line so Claude uses `ask`.

## Run it

```
claude --plugin-dir path/to/rich-ask
```

## Lessons from getting it to load (Claude Code 2.1.347)

| Symptom | Cause | Fix |
| --- | --- | --- |
| Tool never listed | Module refused at load: `$` passed to functions declared inside `register` | Declare every helper that takes `$` at the top of the file |
| `undefined … input.questions` | `tool.run` puts the tool's arguments on the event itself | Read `e.questions`, not `e.input.questions` |
| Answer dropped, output-shape error | A mod tool's `result` must be a string or an array | Return the answer as text |
| Failure with no message | A bare `.catch` hid the error | Report `next.error.kind` and `message` from the catch |
