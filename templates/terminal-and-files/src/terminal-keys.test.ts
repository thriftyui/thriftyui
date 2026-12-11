import { describe, expect, it } from 'vitest'
import { FOCUS_IN, FOCUS_OUT, focusReport, isShiftEnter } from './terminal-keys'

const key = (over: Partial<KeyboardEvent>) => ({ type: 'keydown', key: 'Enter', shiftKey: false, metaKey: false, ctrlKey: false, altKey: false, ...over })

describe('isShiftEnter', () => {
  it('takes Shift+Enter alone as a new line', () => {
    expect(isShiftEnter(key({ shiftKey: true }))).toBe(true)
  })

  it('leaves Enter, other keys, other modifiers and key-ups alone', () => {
    expect(isShiftEnter(key({}))).toBe(false)
    expect(isShiftEnter(key({ shiftKey: true, key: 'a' }))).toBe(false)
    expect(isShiftEnter(key({ shiftKey: true, metaKey: true }))).toBe(false)
    expect(isShiftEnter(key({ shiftKey: true, altKey: true }))).toBe(false)
    expect(isShiftEnter(key({ shiftKey: true, type: 'keyup' }))).toBe(false)
  })
})

describe('focusReport', () => {
  it("reports focus in and out as xterm does, only when the program asked", () => {
    expect(focusReport(true, true)).toBe(FOCUS_IN)
    expect(focusReport(false, true)).toBe(FOCUS_OUT)
    expect(FOCUS_IN).toBe('\x1b[I')
    expect(FOCUS_OUT).toBe('\x1b[O')
    expect(focusReport(true, false)).toBeNull()
    expect(focusReport(false, false)).toBeNull()
  })
})
