// A bell rung in the terminal's output: the BEL character (0x07) on its own.
// The same character also ends an OSC string (a window title, a link), which
// is not a bell (ECMA-48, 8.3.89 and 8.3.143: OSC, DCS, SOS, PM and APC strings
// end at ST; xterm's ctlseqs, "Operating System Commands": OSC ends at BEL or
// ST). So the detector follows those strings across chunks and counts only a
// BEL outside them. Claude Code rings the bell when it finishes or waits for
// the person, with `preferredNotifChannel` set to "terminal_bell"
// (code.claude.com/docs/en/terminal-config, "Get a terminal bell or
// notification").

type State = 'text' | 'escape' | 'string' | 'stringEscape'

/** Opens a string after ESC: OSC `]`, DCS `P`, SOS `X`, PM `^`, APC `_`. */
const OPENS = new Set([']', 'P', 'X', '^', '_'])
/** The same five as single 8-bit C1 characters. */
const OPENS_C1 = new Set(['\x9d', '\x90', '\x98', '\x9e', '\x9f'])

/** A detector fed the output in the order it arrives; each call says whether
 *  that chunk rang the bell. */
export function bellDetector(): (chunk: string) => boolean {
  let state: State = 'text'
  return (chunk) => {
    let rang = false
    for (const ch of chunk) {
      if (state === 'stringEscape') {
        // ESC \ is ST and ends the string; any other ESC aborts it and starts
        // a new escape sequence.
        state = ch === '\\' ? 'text' : 'escape'
        if (state === 'text') continue
      }
      if (state === 'string') {
        if (ch === '\x07' || ch === '\x9c') state = 'text'
        else if (ch === '\x1b') state = 'stringEscape'
        continue
      }
      if (state === 'escape') {
        if (OPENS.has(ch)) state = 'string'
        else if (ch !== '\x1b') state = 'text'
        continue
      }
      if (ch === '\x07') rang = true
      else if (ch === '\x1b') state = 'escape'
      else if (OPENS_C1.has(ch)) state = 'string'
    }
    return rang
  }
}
