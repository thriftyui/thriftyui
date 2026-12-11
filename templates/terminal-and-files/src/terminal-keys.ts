// What the terminal sends Claude Code beyond plain typing.
//
//   Shift+Enter  a new line in the prompt, not a send: Claude Code's own new-line key, Ctrl+J (LF, 0x0a), which
//                works in every terminal (code.claude.com/docs/en/terminal-config, "Enter multiline prompts").
//                ghostty-web sends Shift+Enter as a plain Enter, which sends the prompt.
//   focus        the window coming to the front and going behind, reported as xterm reports focus (CSI I and
//                CSI O, while the program has set DECSET 1004). ghostty-web keeps the mode (hasFocusEvents) but
//                never sends the reports, so a program could not tell the person had looked away -- Claude
//                Code's notice when it finishes or waits is for a person who has.

export const NEWLINE = '\n'
export const FOCUS_IN = '\x1b[I'
export const FOCUS_OUT = '\x1b[O'

type Key = Pick<KeyboardEvent, 'type' | 'key' | 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey'>

/** Whether a key press is Shift+Enter alone, sent as NEWLINE. */
export const isShiftEnter = (e: Key) => e.type === 'keydown' && e.key === 'Enter' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey

/** The focus report for the window's focus, or null when the program has not asked for reports. */
export const focusReport = (focused: boolean, wanted: boolean) => (wanted ? (focused ? FOCUS_IN : FOCUS_OUT) : null)
