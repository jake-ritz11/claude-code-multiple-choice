# What a mod can and can't change in the question picker

Source: the `plugin-authoring` skill for Claude Code 2.1.347 — its `reference.md` and the API
types file `claude-code.d.ts` it writes. Line numbers are in that types file.

## Can

| Lever | What it does | Where it says so |
| --- | --- | --- |
| `ui.render` on `AskUserQuestion` | Draw a tree of our own **above** the engine's dialog, on every surface (terminal, desktop, VS Code, mobile). | `RenderPropsOf.AskUserQuestion`, l. 15072 |
| Room above the dialog | 48 rows on desktop, VS Code and mobile; 12 on the terminal (rows counted at 40 columns). | l. 15072; reference "Above the question dialog" |
| Elements there | `Markdown` (desktop, VS Code, mobile — refused on terminal), `Code` (with `format: 'diff'`), `Svg` (desktop, VS Code, mobile; SMIL/CSS animation runs), `Image` (desktop draws PNG bytes; VS Code and mobile draw its `alt`), `Button`, `Box`, `Text`, `Link`. | `Elements` table, l. 5670-5760; `CodeProps` l. 2340; `SvgProps` |
| Rewrite the questions | `next({ ...e, props: { questions } })` changes what the dialog draws, as long as it still fits the tool's schema. | l. 15086 |
| `tool.call` on `AskUserQuestion` | Read or rewrite the model's input before the dialog opens (e.g. pull rich preview content out of it). | reference "Tools…" |
| `prompt.compose` | Add a system-prompt section teaching Claude a richer preview format. | types, `'prompt.compose'` |
| `$.tool.register` + `$.ui.open({ wait: true })` | Our own question tool, answered from a pane we draw in full: no 4-option cap, any layout. Resolves with the value the pane closes with. | reference "Tools and agent types", `$.ui.open` wait |
| `tool.list` / `tool.offer` | Hide the built-in `AskUserQuestion` from the model so it uses ours. | reference "tool.list" |

## Can't

- **Restyle or replace the engine's dialog.** The engine's node appears exactly once, nothing may
  sit below it, and its keys and answers stay the engine's.
- **Size or place the tree above it:** no width, height, position, offset or revealing `hover`
  there; `blur` is refused there.
- **Follow the dialog's focus.** The props carry only `tool`, `questions`, `metadataSource` and
  `tool_use_id`: nothing says which option is focused, so a tree above the dialog shows every
  option's preview at once (side by side) or keeps its own selection with its own Buttons.
- **Lift the 1-4 questions / 2-4 options cap** inside the built-in dialog: a rewrite that breaks
  the schema is ignored and the original is drawn.
- **Markdown above the dialog on the terminal** (refused there); `Image` only shows as a picture
  on desktop.
- **Panes on mobile are not a sidebar:** the mobile app reports it does not dock panes
  (`isFullscreen` false, l. 16552), so a custom pane there takes the screen. Not yet tested on a
  phone.

## What that means for the four problems

| Problem | Reachable with |
| --- | --- |
| Previews are text only | `Svg`/`Code`/`Markdown`/`Image` above the dialog, or a full custom pane |
| All text looks the same | `Markdown` + `Code` above the dialog (not terminal) |
| Show the difference each choice makes | `Code format="diff"`, side-by-side `Svg`, drawn for the focused or all options |
| Phone: sheet covers the context | The context can be drawn **inside** the dialog's 48-row frame, so it never needs closing |
