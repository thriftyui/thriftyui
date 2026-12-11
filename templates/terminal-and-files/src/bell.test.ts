import { describe, expect, it } from 'vitest'
import { bellDetector } from './bell'

describe('bellDetector', () => {
  it('hears a bell on its own', () => {
    expect(bellDetector()('done\x07')).toBe(true)
  })

  it('does not hear the BEL that ends a window title', () => {
    expect(bellDetector()('\x1b]0;Claude Code\x07prompt')).toBe(false)
    expect(bellDetector()('\x1b]2;title\x1b\\')).toBe(false)
  })

  it('hears a bell after a title, in the same chunk', () => {
    expect(bellDetector()('\x1b]0;title\x07\x07')).toBe(true)
  })

  it('follows a title split across chunks', () => {
    const feed = bellDetector()
    expect(feed('\x1b]0;Clau')).toBe(false)
    expect(feed('de Code\x07')).toBe(false)
    expect(feed('\x07')).toBe(true)
  })

  it('follows an ST split across chunks', () => {
    const feed = bellDetector()
    expect(feed('\x1b]8;;https://example.com\x1b')).toBe(false)
    expect(feed('\\link\x07')).toBe(true)
  })

  it('ignores other escape sequences, and hears nothing in plain output', () => {
    expect(bellDetector()('\x1b[31mred\x1b[0m')).toBe(false)
    expect(bellDetector()('plain text\r\n')).toBe(false)
  })
})
