# thriftyui

React components on Radix and Tailwind CSS for building agent-powered
applications. Built on Radix Primitives and Radix Colors and styled with
Tailwind CSS 4, they support light and dark mode, any Radix Colors scale
as the accent or neutral colour, adjustable corners, and right-to-left
languages.

Documentation, with every component's examples: [thriftyui.com](https://www.thriftyui.com).

## Requirements

- React 19
- Tailwind CSS 4.3 or later
- The browsers Tailwind 4 supports: Chrome 111, Safari 16.4 and Firefox
  128, or later ([Tailwind: browser support](https://tailwindcss.com/docs/compatibility#browser-support))

## Install

```sh
npm install thriftyui
```

## Set up

Add these lines to your app's main CSS file:

```css
@import "tailwindcss";
@import "thriftyui/theme.css";
@source "../node_modules/thriftyui/dist";
```

They import Tailwind, then the kit's theme. The `@source` line tells
Tailwind to scan the kit's files, which it skips in `node_modules` by
default ([Tailwind: registering sources](https://tailwindcss.com/docs/detecting-classes-in-source-files#explicitly-registering-sources)).
Its path goes from your CSS file to the package.

## Use

Import each component from its own path, or import them all from the
root:

```tsx
import { Button } from 'thriftyui/button'
import { Dialog, DialogContent, DialogTrigger } from 'thriftyui/dialog'
import { Combobox } from 'thriftyui'
```

Every component file starts with `"use client"`, as Radix's do, so the
kit works in apps that use React Server Components. A server component
can use the kit's parts directly, and its plain functions (`cn`,
`listDate`) run on the server. When a page is rendered on a server, the
columns are drawn as on a wide window and hidden by CSS below 1024px, so
the page looks right at any width before its JavaScript runs.

## What's included

**Components**, each its own entry: accordion, alert-dialog,
approval-card, aspect-ratio (and AccessibleIcon), avatar, badge,
bank-card (a plate shaped like a bank card, and Guilloche), breadcrumb,
button, button-group, calendar, callout, card, chat, checkbox,
collapsible, column and column-drawer (columns beside or over a page;
sheets on a phone; a bottom one closes when dragged down), combobox,
command (and CommandDialog), context-menu, data-table, date-picker,
diff, dialog and dialog-drawer (its header and footer, and a drawer
rising from the footer), dropdown-menu, empty, feed (and AutoFeed),
field (a label, a control, a description and an error, wired together),
form, gallery, hover-card, input, input-group, kbd, knob, label,
list-detail, markdown (needs react-markdown and remark-gfm), menubar,
meter, nav-bar (a phone's bar of an app's sections), nav-list,
navigation-menu, number-field, one-time-password-field, page (Layout,
Page and its header, content and footer), pagination,
password-toggle-field, popover, progress, radio-group, resizable,
rolling-number, rolling-text, scroll-area, segmented-control, select,
separator, sheet (from the bottom; drag it to close or to change its
height), skeleton, skip-link, slider, sparkline, spinner, switch, table,
tabs, textarea, tips, toast, todo-list, toggle, toggle-group, tool-call,
toolbar, tooltip, tree (the W3C's Tree View), typography (Heading, Text,
Link, Code, CodeBlock, Blockquote), video, wheel.

**Hooks**: use-focus-on-change, use-media-query, and use-pan-zoom (for
zooming and moving something bigger than its box).

**Helpers**: command-match; date (startOfDay, sameDay, listDate);
page-range; portal-container; and steady (words that keep their bold
width, used by the tabs).

**Shared class lists**: cell, button-class, menu-class, surface, and
`cn`.

## Chat

`thriftyui/chat` draws an assistant's conversation from what your app
gives it:

- `Conversation`: a named log. It's marked busy while a reply streams,
  so a screen reader reads the reply once, whole.
- `Message`
- `Pending`
- `Sources`: an answer's numbered citations
- `Suggestions`
- `AiNotice`: the line that says an AI is answering
- `Composer`: the message box. Enter sends, Shift+Enter starts a new
  line, and Stop appears while a reply comes in. With `commands`, it adds
  a "/" menu, matched by `thriftyui/command-match`.

It doesn't call any model itself: your app's server does that, with its
own key.

For an assistant that does work (reads files, runs commands), each of
these is its own entry:

- `ToolCall`: a line saying what it did, which opens to show the details
- `Diff`: an edit's removed and added lines
- `TodoList`: its to-do list; each item's state is shown as a shape and
  a word
- `ApprovalCard`: asks before it acts, with Allow, Always allow and Deny

For replies in Markdown, use `thriftyui/markdown`. It's a separate entry
(not in the root), and it needs two packages that you install only if
you use it:

```sh
npm install react-markdown remark-gfm
```

HTML in a reply is escaped, and unsafe links go nowhere (react-markdown's
defaults). `linkAs` on `Markdown` and `Sources` draws their links with
your app's router, so following a link keeps the conversation.

## Theme

Colours are semantic scales (Radix Colors calls them
[semantic aliases](https://www.radix-ui.com/colors/docs/overview/aliasing)):
`neutral`, `accent`, `danger`, `success` and `warning`, 12 steps each
(`bg-neutral-2`, `text-accent-12`, `bg-danger-9`). By default, neutral
is Radix's gray, accent is blue, danger is red, success is green and
warning is yellow.

### Dark mode

Add the `dark` class to the root element, or to any part. Radix Colors'
dark scales and Tailwind's `dark:` both follow it.

To switch while the page is open, call `setDark(dark)` from
`thriftyui/set-dark`. It turns off transitions for that moment, so the
whole page changes at once.

On a page rendered on a server, set the class with a script in the head,
before the first paint, and add `suppressHydrationWarning` to `<html>`
so React expects the class the server didn't send
([React: suppressHydrationWarning](https://react.dev/reference/react-dom/components/common#common-props)).

### Any Radix scale

Import the presets, then set attributes on the root or on any part:

```css
@import "thriftyui/themes.css";
```
```html
<html data-accent="indigo" data-neutral="slate">
```

- Accents: amber, blue, bronze, brown, crimson, cyan, gold, grass, green,
  indigo, iris, jade, lime, mint, orange, pink, plum, purple, red, ruby,
  sky, teal, tomato, violet, yellow, gray.
- Neutrals: gray, mauve, slate, sage, olive, sand.
- `data-success` and `data-warning` accept any accent. `data-danger`
  accepts the 16 that keep its text at 4.5:1 over every neutral (listed
  in `themes.css`).

Contrast: text meets WCAG AA (4.5:1) in light and dark. Every accent
with gray, and every neutral with blue, was checked with axe in Chrome
over the kit's components, and the colour pairs the kit uses were
computed for all 150 combinations from Radix Colors' values. Anything
that shows a control or its state (focus rings, the edges of fields,
checkboxes and radios, tracks, a selected radio, a bar's fill) has at
least 3:1 contrast against its surroundings, over the same 150
combinations ([WCAG 2.2, 1.4.11 Non-text Contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast)).
The steps it uses are in `theme.css`.

If your app has one fixed theme, you can skip the presets and point the
aliases at your scale in your own CSS.

### Or Tailwind's palette

Instead of Radix's scales, you can set each semantic scale's 12 steps
from a Tailwind colour family, for light and dark, after the theme. The
theme studio's Tailwind tab on thriftyui.com writes this for you (Copy
theme). A theme uses one or the other, never a mix. The shades are
chosen so the same contrast holds; with some neutrals, a few accents are
left out, because their fill wouldn't show on a track.

A Tailwind theme also brings back Tailwind's own colour classes
(`bg-rose-500`), which the kit otherwise turns off, for one-off touches:

```css
@import "tailwindcss/theme.css" layer(theme);
```

### Or a shadcn theme

If your project's colours are shadcn's tokens (`--background`,
`--primary`, `--ring`, the `--sidebar` set and `--radius`, under `:root`
and `.dark`; see [shadcn: theming](https://ui.shadcn.com/docs/theming)),
the kit's parts use that theme. Import it after the kit's theme, along
with Tailwind's palette, which a shadcn project's code may use:

```css
@import "tailwindcss";
@import "thriftyui/theme.css";
@import "thriftyui/shadcn.css";
@import "tailwindcss/theme.css" layer(theme);
@source "../node_modules/thriftyui/dist";
/* then the project's :root, .dark and @theme inline, as shadcn writes them */
```

A solid button uses `--primary`, a plain one `--secondary`, a field's
edge `--input`, the focus ring `--ring`, a column `--sidebar`, anything
selected or highlighted `--accent`, and the corners `--radius`. The
steps between shadcn's roles are mixed from them. The contrast described
above applies to the kit's own themes; with a shadcn theme, contrast
depends on that theme. Use one of the three (Radix, Tailwind or shadcn),
never a mix.

### A part's own colour

Each part's colours have their own names: `--button-solid`,
`--field-border`, `--focus`, `--choice-on`, `--chosen`, `--badge-accent`,
`--card`, `--popover` (popovers, menus, select lists and toasts; the
card's colour unless set), `--overlay` (the shade behind a dialog or
sheet), `--bank-card`, `--message-own` (a message the person sent), and
more, listed in `theme.css`. Each follows a semantic scale's step unless
you set it, so a theme can, for example, colour only solid buttons. The
theme studio's Tailwind tab sets them, and warns when a pair falls short
of WCAG's contrast.

### Corners

`data-radius="none" | "small" | "medium" | "large"` scales every corner.
Medium matches Tailwind's own sizes.

### Shadows

None by default. `data-shadow="small" | "medium" | "large"` gives
popovers, menus and select lists a lighter shadow, and dialogs and
floating columns a deeper one, from Tailwind's shadow sizes.

### Finish

Flat by default. `data-finish="metal"` gives every header, footer and
the bottom bar a metal look: a smooth shading from the neutral's step 1
to its step 4, in light and dark.

`data-finish="zebra"`, `"leopard"`, `"tiger"`, `"sprinkles"` (formerly
`"funfetti"`, which still works), `"sky"` or `"fishtank"` gives them a
pattern under a veil of the bar's own colour, with the bars' grey text at
the neutral's darkest step. To offer these, add
`@import "thriftyui/patterns.css";` after the theme (about 440 KB,
including the tiles).

The fish tank swims while the pointer is over a bar. Add
`data-finish-motion="loop"` to keep it swimming; your app should then
give people a way to turn that off
([WCAG 2.2, 2.2.2 Pause, Stop, Hide](https://www.w3.org/TR/WCAG22/#pause-stop-hide)).

Anything else can use the finish too, following the same setting: add
the `finish` class. `--metal` is always the metal, whatever the setting.

### Density

`data-scaling="90%" | "95%" | "100%" | "105%" | "110%"` (Radix Themes'
steps) scales the bars' heights, the rows and the columns' widths, but
not the text. The default is 100%.

### Font

The kit uses Tailwind's `--font-sans`, which is the system font by
default:

```css
@theme inline { --font-sans: "Inter", sans-serif; }
```

## Right to left

Set `dir="rtl"` on the root, and wrap your app in Radix's direction
provider, which Radix's parts and the kit's read:

```tsx
import * as Direction from 'radix-ui/direction'
<Direction.Provider dir="rtl">...</Direction.Provider>
```

Text, spacing, menus, arrows and slide-ins are mirrored. A column's
`side` is where it is on the screen in either direction: in a
right-to-left app, give navigation `side="right"` if that's where it
belongs.
