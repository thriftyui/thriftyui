import { isTauri } from '@tauri-apps/api/core'
import { getName } from '@tauri-apps/api/app'
import { CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu } from '@tauri-apps/api/menu'

// Terminal and files' menu bar, as Thrifty Builder's is (ThriftyUI's repository: builder/src/menu.ts): the app's
// menu, File, Edit, View and Window, in the order Apple's Human Interface Guidelines give ("The menu bar"). The app's
// menu holds About and Settings (Command-Comma). File: New Project, Open, Open Recent before a project is open; Close
// Project and Show Archive in Finder while one is. Edit is the system's own, so text fields and the terminal keep their
// keys. View: each column shown or hidden worded for what it will do, and the left column's Files or Rules and Skills -- the switches live here, not
// over the window. Built with Tauri's menu API; in a browser there is no menu bar. Its keys are the Mac's standard
// ones, so they take nothing Claude Code uses in the terminal.

/** File's own, before a project is open: New Project, Open, Open Recent. */
export interface FileActions {
  newProject: () => void
  open: () => void
  openRecent: (path: string) => void
  /** Open Recent > Clear Menu: the list emptied, the projects' folders untouched. */
  clearRecent: () => void
}

/** What the open project offers: File's and View's items, and Settings. */
export interface ProjectViewActions {
  settings: () => void
  close: () => void
  showArchive: () => void
  toggleLeft: () => void
  toggleRight: () => void
  left: (which: 'files' | 'rules') => void
}

/** View as it stands, so each item says what it will do and the current one is ticked. */
export interface ViewState {
  leftOpen: boolean
  rightOpen: boolean
  left: 'files' | 'rules'
}

let fileActions: FileActions | null = null
let projectView: ProjectViewActions | null = null

type Items = Awaited<ReturnType<typeof build>>
let items: Promise<Items> | null = null

async function build() {
  const separator = () => PredefinedMenuItem.new({ item: 'Separator' })
  const name = await getName()
  const settings = await MenuItem.new({ id: 'settings', text: 'Settings...', accelerator: 'CmdOrCtrl+,', enabled: false, action: () => projectView?.settings() })
  const appMenu = await Submenu.new({
    text: name,
    items: [
      await PredefinedMenuItem.new({ item: { About: null } }),
      await separator(),
      settings,
      await separator(),
      await PredefinedMenuItem.new({ item: 'Services' }),
      await separator(),
      await PredefinedMenuItem.new({ item: 'Hide' }),
      await PredefinedMenuItem.new({ item: 'HideOthers' }),
      await PredefinedMenuItem.new({ item: 'ShowAll' }),
      await separator(),
      await PredefinedMenuItem.new({ item: 'Quit' }),
    ],
  })

  const newProject = await MenuItem.new({ id: 'new-project', text: 'New Project...', accelerator: 'CmdOrCtrl+N', enabled: false, action: () => fileActions?.newProject() })
  const open = await MenuItem.new({ id: 'open', text: 'Open...', accelerator: 'CmdOrCtrl+O', enabled: false, action: () => fileActions?.open() })
  const recent = await Submenu.new({ id: 'open-recent', text: 'Open Recent', enabled: false, items: [] })
  const close = await MenuItem.new({ id: 'close-project', text: 'Close Project', accelerator: 'CmdOrCtrl+W', enabled: false, action: () => projectView?.close() })
  const archive = await MenuItem.new({ id: 'show-archive', text: 'Show Archive in Finder', enabled: false, action: () => projectView?.showArchive() })
  const file = await Submenu.new({ text: 'File', items: [newProject, open, recent, await separator(), close, await separator(), archive] })

  const edit = await Submenu.new({
    text: 'Edit',
    items: [
      await PredefinedMenuItem.new({ item: 'Undo' }),
      await PredefinedMenuItem.new({ item: 'Redo' }),
      await separator(),
      await PredefinedMenuItem.new({ item: 'Cut' }),
      await PredefinedMenuItem.new({ item: 'Copy' }),
      await PredefinedMenuItem.new({ item: 'Paste' }),
      await PredefinedMenuItem.new({ item: 'SelectAll' }),
    ],
  })

  const leftColumn = await MenuItem.new({ id: 'left-column', text: 'Hide Files', enabled: false, action: () => projectView?.toggleLeft() })
  const rightColumn = await MenuItem.new({ id: 'right-column', text: 'Hide Claude', enabled: false, action: () => projectView?.toggleRight() })
  const files = await CheckMenuItem.new({ id: 'left-files', text: 'Files', checked: true, enabled: false, action: () => projectView?.left('files') })
  const rules = await CheckMenuItem.new({ id: 'left-rules', text: 'Rules and Skills', checked: false, enabled: false, action: () => projectView?.left('rules') })
  const viewMenu = await Submenu.new({
    text: 'View',
    items: [leftColumn, rightColumn, await separator(), files, rules, await separator(), await PredefinedMenuItem.new({ item: 'Fullscreen' })],
  })

  const windows = await Submenu.new({
    text: 'Window',
    items: [await PredefinedMenuItem.new({ item: 'Minimize' }), await PredefinedMenuItem.new({ item: 'Maximize' })],
  })

  const menu = await Menu.new({ items: [appMenu, file, edit, viewMenu, windows] })
  await menu.setAsAppMenu()
  return { settings, newProject, open, recent, close, archive, leftColumn, rightColumn, files, rules }
}

/** The menu, built the first time it is asked for; nothing in a browser. */
const ready = () => {
  if (!isTauri()) return null
  items ??= build()
  return items
}

// Each change to the menu waits for the one before it: two at once -- Open Recent emptied and refilled twice over --
// would each remove what the other had already removed.
let queue: Promise<void> = Promise.resolve()
const quietly = (run: (i: Items) => Promise<void>) => {
  const menu = ready()
  if (!menu) return
  queue = queue
    .then(() => menu)
    .then(run)
    .catch(() => {})
}

/** File's New Project, Open and Open Recent, in use before a project is open; null while one is. */
export function setFileActions(next: FileActions | null) {
  fileActions = next
  quietly(async ({ newProject, open, recent }) => {
    for (const item of [newProject, open, recent]) await item.setEnabled(!!next)
  })
}

/** File > Open Recent: the projects opened before, newest first. */
export function showRecent(paths: string[]) {
  quietly(async ({ recent }) => {
    for (let n = (await recent.items()).length; n > 0; n--) await recent.removeAt(0)
    for (const path of paths.slice(0, 12)) await recent.append(await MenuItem.new({ text: path.split('/').pop() || path, action: () => fileActions?.openRecent(path) }))
    if (paths.length) {
      await recent.append(await PredefinedMenuItem.new({ item: 'Separator' }))
      await recent.append(await MenuItem.new({ text: 'Clear Menu', action: () => fileActions?.clearRecent() }))
    }
  })
}

/** The open project's items, in use while one is open; out of use with none. */
export function setProjectViewActions(next: ProjectViewActions | null) {
  projectView = next
  quietly(async ({ settings, close, archive, leftColumn, rightColumn, files, rules }) => {
    for (const item of [settings, close, archive, leftColumn, rightColumn, files, rules]) await item.setEnabled(!!next)
  })
}

/** View as it stands. */
export function showViewState(s: ViewState) {
  quietly(async ({ leftColumn, rightColumn, files, rules }) => {
    const leftName = s.left === 'rules' ? 'Rules and Skills' : 'Files'
    await leftColumn.setText(s.leftOpen ? `Hide ${leftName}` : `Show ${leftName}`)
    await rightColumn.setText(s.rightOpen ? 'Hide Claude' : 'Show Claude')
    await files.setChecked(s.left === 'files')
    await rules.setChecked(s.left === 'rules')
  })
}
