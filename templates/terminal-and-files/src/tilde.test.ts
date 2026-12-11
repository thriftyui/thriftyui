import { describe, expect, it } from 'vitest'
import { tilde } from './tilde'

describe('tilde', () => {
  const home = '/Users/someone'
  it('writes the home folder as ~', () => {
    expect(tilde('/Users/someone/Documents/Thrifty Builder', home)).toBe('~/Documents/Thrifty Builder')
    expect(tilde('/Users/someone', home)).toBe('~')
  })
  it('takes a home folder given with a trailing slash', () => {
    expect(tilde('/Users/someone/apps', `${home}/`)).toBe('~/apps')
  })
  it('leaves a path outside the home folder as it is', () => {
    expect(tilde('/Volumes/Work/apps', home)).toBe('/Volumes/Work/apps')
  })
  it('does not take a folder whose name only starts the same', () => {
    expect(tilde('/Users/someone-else/apps', home)).toBe('/Users/someone-else/apps')
  })
  it('shows the path whole while the home folder is not yet known', () => {
    expect(tilde('/Users/someone/apps', '')).toBe('/Users/someone/apps')
  })
})
