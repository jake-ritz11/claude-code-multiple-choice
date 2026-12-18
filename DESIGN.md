# Question card design

Checked against [STANDARDS.md](https://github.com/jake-ritz11/ritz-interface-studies/blob/main/STANDARDS.md) in
ritz-interface-studies.

**Who it is for:** someone looking at the study who wants to see how Claude Code's multiple-choice question card
works today and what the redesign changes: they switch question sets, layouts, devices and themes, hover or tap
options to change the preview, and answer the questions through to Send.

**Look:** two looks on one page, on purpose. The page around the demos uses the studies' tokens from `app.css`
(`--bg`, `--paper`, `--ink`, `--sub`, `--line`, `--muted`, `--stage`, `--dot`, one orange `--hot` for focus and
link hover, `--ease`), Helvetica Neue, and `ui-monospace` for the eyebrow (`study/demos/index.html:14-21,32`). The
page chrome is light only: the Theme toggle switches the card, not the page (`index.html:792`). The card, desktop
window and iPhone imitate Claude's own apps, not the terminal: colors are claude.ai `--cds-*` tokens or sampled
from screenshots (`index.html:8-13,258`), with a blue focus ring, a clay submit key (`index.html:109`) and the
system font on the iPhone (`index.html:260`). That is justified: the redesign has to read as Claude Code's card
next to today's. The previews inside the card draw the sample project in its own palette
(`visual-sets.js:4`), since they are content. "Earlier explorations" (`explorations.html:8-10`) keeps an older
palette and font of its own, not the studies' look.

**Screens:** Redesign (the card in a desktop window or on an iPhone, with four layouts: Split, Expand, Side by
side, Cards, plus notes on why), Today (today's desktop card and iPhone card side by side, rebuilt from
screenshots), Earlier explorations (directions A, B and C), and an embed mode (`?embed=desktop|phone|card`) that
frames one device for another page (`index.html:501-504,779-783`). `mod/rich-ask` is a parked spike and not covered.

| # | Rule | Status | How, or why not |
| - | ---- | ------ | --------------- |
| 1 | A component lays out from its own width | met | Each view is a size container (`.view{container-type:inline-size}`), and the notes leave the stage's side when the view, not the window, drops under the 1108 px the two need side by side (`@container (max-width:1108px)` in `study/demos/index.html`). The device is drawn at a fixed 820 px or 414 px and scaled to the stage's measured width by `fit()`. A typed "Something else" answer wraps inside its row and in the sent bubbles (`.user,.ipuser,.ot,.ipt{overflow-wrap:anywhere}`, with `min-width:0` on the flex tracks). Code clipping in `.tcode` and `.cm code` is on purpose, as today's box clips. |
| 2 | Decide what keeps the last 300 pixels | met | Under 700 px the Redesign opens on the Phone device (`index.html:489-490`), the desktop window stays at full size scaled down and read-only with a note saying so (`index.html:88-89,724`), the layout switch moves to the top of a two-column control grid and its buttons scroll sideways (`index.html:80-85`), and the notes drop below the stage under 1100 px (`index.html:75`). A resize only rescales (`index.html:500`) and never re-renders, so a half-typed answer survives it. |
| 3 | Keep the next action in reach | not used | No long list: a question has three to five options. The site header is sticky (`index.html:23`). |
| 4 | Layouts hold still as content changes | met | The page reserves its gutters (`html{scrollbar-gutter:stable both-edges}`), and so do the three inner scrollers, `.transcript`, `.ipchat` and `.ipbody`, so a card that grows past the window's height does not narrow the content. Every option's preview is stacked in one grid cell and swapped by `visibility`, so the box keeps its size on hover; the check mark keeps its room with `visibility:hidden`; scroll positions are kept across re-renders. |
| 5 | A filter keeps the other choices in view | not used | No filtering. |
| 6 | A number shows what it is made of | met | Counts come with their total: "2 of 4" on the pager (`index.html:582,668`), "3 of 4 pages" in the multi-select preview (`index.html:528`), "N selected" in the footer (`index.html:578`). A value change shows the base, the new value and the difference: ×2 → ×3, 240 → 360 dmg (+120) (`index.html:529-533`). There are no percentages outside sample content. |
| 7 | Show what moves when one thing changes | not used | The questions do not depend on each other. |
| 8 | Show the shape of what is coming | not used | No requests: every question set is in the page (`index.html:400-472`, `visual-sets.js`). |
| 9 | Say whether a save is a promise or a fact | not used | Send all writes the answers into the chat on the page; nothing is saved or sent anywhere (`index.html:631`). |
| 10 | Pick the curve for the job | met | Reduced motion stops the logo previews, the iPhone's working dots and every looping preview in `visual-sets.js` (`.vx,.vx *{animation:none!important}`), which then show their still frame; the preview strip scrolls without smoothing; the dropdown's fade and scale turn off (`select.css`). The toast and the dropdown use the studies' `--ease` (`cubic-bezier(.23,1,.32,1)`) at 200 ms or less. |
| 11 | Motion can be interrupted | met | The states that reverse use transitions: the toast's opacity (`index.html:342`) and the segmented buttons (`index.html:40`). Moving focus between options swaps the preview at once. Keyframes are used only for the looping previews, which are the content being shown, not a state of the page. |
| 12 | A menu grows from its trigger | met | Question set uses the studies' dropdown (`study/demos/select.js`, `select.css`, ported from ritz-interface-studies): the native select keeps the value, the menu grows from the trigger's corner and opens upward when there is more room above, the chosen set keeps a check, and it takes arrow keys, Home/End, type-to-find and Escape. Browsers without popover keep the native select. |
| 13 | The second tooltip comes at once | met | One labeled icon button per view, Full screen, with `title` and `aria-label` that change with its state (`index.html:371,378,494`); no neighbor shows a label, so there is no second one to wait for. The other icon buttons (pager arrows, ×, submit) have `aria-label` without a visible label (`index.html:558,582,668`). |
