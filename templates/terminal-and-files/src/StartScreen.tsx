import { useEffect, useState } from 'react'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { homeDir } from '@tauri-apps/api/path'
import { open as openDialog } from '@tauri-apps/plugin-dialog'
import { FolderOpen, FolderPlus, X } from 'lucide-react'
import { Button } from 'thriftyui/button'
import { CELL, CELL_ICON, ROW } from 'thriftyui/cell'
import { cn } from 'thriftyui/cn'
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from 'thriftyui/dialog'
import { Input } from 'thriftyui/input'
import { Label } from 'thriftyui/label'
import { Heading } from 'thriftyui/typography'
import { tilde } from './tilde'

// The window before a project is open: Thrifty Builder's start screen
// (ThriftyUI's repository: builder/src/StartScreen.tsx) without its
// templates: the name, a line, New project and Open, and the recent projects
// in a list that scrolls past about six of them, each with an X that takes it
// off Recent. The whole window, no columns and no
// bar, since Settings and Claude belong to an open project.
//
// New project opens the kit's Dialog: its name, and where it goes
// (Change... opens the Mac's folder picker). What it makes -- a blank
// folder, nothing in it: src-tauri/src/folder.rs, create_blank. Change...
// is the kit's button with an edge and the page's ground, as Builder's is.
//
// The page's main content, its name the page's one heading (axe-core,
// landmark-one-main and page-has-heading-one).

const OUTLINE = 'border border-neutral-6 bg-neutral-1 font-semibold text-neutral-12'

const nameOf = (path: string) => path.split('/').filter(Boolean).pop() ?? path

export function StartScreen({
  recent,
  opening,
  error,
  onOpen,
  onCreate,
  onForget,
  askNew = 0,
}: {
  recent: string[]
  opening: boolean
  error: string | null
  onOpen: (path: string) => void
  /** Makes and opens a project; true when it was made. */
  onCreate: (parent: string, name: string) => Promise<boolean>
  /** Takes a project off Recent; its folder and files stay where they are. */
  onForget?: (path: string) => void
  /** Counted up by the menu bar's New Project, which opens the New project dialog. */
  askNew?: number
}) {
  const [making, setMaking] = useState(false)
  const [asked, setAsked] = useState(askNew)
  if (askNew !== asked) {
    setAsked(askNew)
    setMaking(true)
  }
  const [name, setName] = useState('')
  const [parent, setParent] = useState('')
  // Folders shown with ~ for the home folder, so the account's name is not on screen (./tilde.ts); until the
  // home folder is known, none is shown whole.
  const [home, setHome] = useState('')
  useEffect(() => {
    if (isTauri()) homeDir().then(setHome, () => {})
  }, [])
  const shown = (path: string) => (home ? tilde(path, home) : '…')
  useEffect(() => {
    if (making && !parent && isTauri()) invoke<string>('default_parent').then(setParent, () => {})
  }, [making, parent])
  const openExisting = async () => {
    if (!isTauri()) return
    // Open starts where new ones are made (default_parent), as New's folder does.
    const where = await invoke<string>('default_parent').catch(() => '')
    const p = await openDialog({ directory: true, multiple: false, defaultPath: where || undefined }).catch(() => null)
    if (typeof p === 'string') onOpen(p)
  }
  const pickParent = async () => {
    if (!isTauri()) return
    const p = await openDialog({ directory: true, multiple: false, defaultPath: parent || undefined }).catch(() => null)
    if (typeof p === 'string') setParent(p)
  }
  return (
    <main className="flex h-dvh w-full flex-col items-center justify-center gap-4 overflow-y-auto bg-neutral-1 p-6 text-neutral-12">
      <Heading level={1} size={3} className="font-bold">
        Terminal and files
      </Heading>
      <p className="max-w-xs text-center text-xs text-neutral-11">Start a new project, or open one you have.</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Dialog open={making} onOpenChange={setMaking}>
          <Button variant="solid" onClick={() => setMaking(true)} disabled={opening}>
            <FolderPlus aria-hidden />
            New project
          </Button>
          <DialogContent>
            <form
              aria-label="New project"
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim() && parent) void onCreate(parent, name.trim()).then((made) => made && setMaking(false))
              }}
            >
              <DialogHeader>
                <DialogTitle>
                  <span className="pattern-text">New project</span>
                </DialogTitle>
                <DialogClose aria-label="Close" className={CELL}>
                  <X aria-hidden className={CELL_ICON} />
                </DialogClose>
              </DialogHeader>
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                <div className="flex flex-col gap-1">
                  <Label htmlFor="new-project-name" className="text-xs">
                    Name
                  </Label>
                  <Input id="new-project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="my-project" autoFocus />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium">Where</span>
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-neutral-11" title={parent ? shown(parent) : undefined}>
                      {parent ? shown(parent) : '…'}
                    </span>
                    <Button type="button" onClick={() => void pickParent()} className={OUTLINE}>
                      Change…
                    </Button>
                  </div>
                </div>
                {error && making && (
                  <p role="alert" className="text-[11px] text-danger-11">
                    {error}
                  </p>
                )}
              </div>
              <DialogFooter className="items-center justify-end gap-2 px-3">
                <DialogClose asChild>
                  <Button type="button" variant="ghost">
                    Cancel
                  </Button>
                </DialogClose>
                <Button type="submit" variant="solid" disabled={opening || !name.trim() || !parent}>
                  Create
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Button onClick={() => void openExisting()} disabled={opening} className={OUTLINE}>
          <FolderOpen aria-hidden />
          Open
        </Button>
      </div>
      {error && !making && (
        <p role="alert" className="max-w-xs text-center text-[11px] text-danger-11">
          {error}
        </p>
      )}
      {recent.length > 0 && (
        <section aria-labelledby="recent-projects" className="flex w-full max-w-sm flex-col gap-1 pt-2">
          <p id="recent-projects" className="text-[10px] font-semibold tracking-wide text-neutral-11 uppercase">
            Recent
          </p>
          {/* The kit's rows (thriftyui/cell, ROW), in a list as tall as they
              are; past about six it scrolls with the system's own scroll bar.
              Each opens its project; its X takes it off Recent, the folder
              untouched. As Thrifty Builder's start screen has it. */}
          <ul className="flex max-h-[22rem] flex-col divide-y divide-neutral-6 overflow-y-auto">
            {recent.map((p) => (
              <li key={p} className="flex">
                <button type="button" disabled={opening} onClick={() => onOpen(p)} className={cn(ROW, 'min-w-0 flex-1 py-1.5')}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-neutral-12">{nameOf(p)}</span>
                    <span className="block truncate text-xs">{shown(p)}</span>
                  </span>
                </button>
                {onForget && (
                  <button
                    type="button"
                    disabled={opening}
                    onClick={() => onForget(p)}
                    aria-label={`Remove ${nameOf(p)} from Recent`}
                    title="Remove from Recent"
                    className={cn(CELL, 'me-1.5 size-8 shrink-0 self-center')}
                  >
                    <X aria-hidden className={CELL_ICON} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
