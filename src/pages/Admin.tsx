import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { countControls, type Script, type Ui } from '../lib/data'
import { PageHead } from './shared'

// Admin: sign in, then add, edit, hide or delete scripts. A script is a name, a cover and its menu ("UI JSON"),
// which `node Template/tools/script-ui/run.mjs <game>` writes to Website/script-ui/<game>.json.
// Showcases come from YouTube and executors from WEAO, so there is nothing to manage for those.

type Row = Script & { ui?: Ui | null }
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function Editor({ row, onDone }: { row: Partial<Row>; onDone: () => void }) {
  const [v, setV] = useState<Partial<Row>>(row)
  const [json, setJson] = useState(row.ui ? JSON.stringify(row.ui, null, 2) : '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (patch: Partial<Row>) => setV((old) => ({ ...old, ...patch }))

  async function upload(file: File) {
    setBusy(true); setError('')
    const path = `scripts/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`
    const { error } = await supabase!.storage.from('media').upload(path, file)
    if (error) setError(`Upload failed: ${error.message}`)
    else set({ cover_url: supabase!.storage.from('media').getPublicUrl(path).data.publicUrl })
    setBusy(false)
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    let ui: Ui | null = null
    if (json.trim()) {
      try { ui = JSON.parse(json) } catch { setError('The UI JSON is not valid JSON. Paste the whole file again.'); return }
      if (!Array.isArray(ui?.tabs)) { setError('The UI JSON has no "tabs" list. Paste the file made by the script-ui tool.'); return }
    }
    setBusy(true); setError('')
    const { error } = await supabase!.from('scripts').upsert({
      ...v, ui, controls: countControls(ui), name: v.name || ui?.game, slug: slugify(v.slug || v.name || ui?.game || ''), updated_at: new Date().toISOString(),
    })
    setBusy(false)
    if (error) setError(`Not saved: ${error.message}`)
    else onDone()
  }

  return (
    <form className="editor" onSubmit={save}>
      <h2>{row.id ? 'Edit script' : 'New script'}</h2>
      <label><span>Game name</span><input value={v.name ?? ''} onChange={(e) => set({ name: e.target.value })} required /></label>
      <label><span>Key</span><input value={v.slug ?? ''} onChange={(e) => set({ slug: e.target.value })} />
        <small>The game's folder name, for example "dbog". It picks the Roblox cover automatically. Filled in from the name if left empty.</small></label>
      <label><span>UI JSON</span>
        <textarea rows={10} value={json} onChange={(e) => setJson(e.target.value)} placeholder='{ "game": "...", "tabs": [ ... ] }' spellCheck={false} />
        <small>Run <code>node Template/tools/script-ui/run.mjs &lt;game&gt;</code> and paste <code>Website/script-ui/&lt;game&gt;.json</code> here. This is the menu shown by "View features".</small></label>
      <label><span>Cover image</span>
        <span className="imgfield">
          {v.cover_url && <img src={v.cover_url} alt="" />}
          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          {v.cover_url && <button type="button" className="btn" onClick={() => set({ cover_url: null })}>Remove image</button>}
        </span>
        <small>Optional. Without one, the game's Roblox thumbnail is used.</small></label>
      <label><span>Position in the list</span><input type="number" value={v.sort_order ?? 0} onChange={(e) => set({ sort_order: +e.target.value })} /></label>
      <label className="check"><span>Visible on the site</span><input type="checkbox" className="toggle" checked={v.published ?? true} onChange={(e) => set({ published: e.target.checked })} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save script'}</button>
        <button type="button" className="btn" onClick={onDone}>Cancel</button>
      </div>
    </form>
  )
}

function Manager() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [editing, setEditing] = useState<Partial<Row> | null>(null)
  const [error, setError] = useState('')

  async function load() {
    const { data, error } = await supabase!.from('scripts').select('*').order('sort_order')
    if (error) setError(`Could not load scripts: ${error.message}`)
    setRows((data as Row[]) ?? [])
  }
  useEffect(() => { load() }, [])

  async function remove(r: Row) {
    if (!confirm(`Delete "${r.name}"? This cannot be undone.`)) return
    const { error } = await supabase!.from('scripts').delete().eq('id', r.id!)
    if (error) setError(`Not deleted: ${error.message}`)
    load()
  }
  async function toggle(r: Row) {
    const { error } = await supabase!.from('scripts').update({ published: !r.published }).eq('id', r.id!)
    if (error) setError(`Not changed: ${error.message}`)
    load()
  }
  // Inserts the menus shipped with the site (public/ui/), in their listed order.
  async function importStarter() {
    try {
      const base = import.meta.env.BASE_URL
      const index: Script[] = await (await fetch(`${base}ui/index.json`)).json()
      const full = await Promise.all(index.map(async (s, i) => ({ ...s, sort_order: i + 1, ui: await (await fetch(`${base}ui/${s.slug}.json`)).json() })))
      const { error } = await supabase!.from('scripts').insert(full)
      if (error) setError(`Import failed: ${error.message}`)
    } catch { setError('Import failed: the starter menus could not be read.') }
    load()
  }

  if (editing) return <Editor row={editing} onDone={() => { setEditing(null); load() }} />
  return (
    <>
      <p><button className="btn primary" onClick={() => setEditing({ published: true, sort_order: (rows?.length ?? 0) + 1 })}>Add script</button></p>
      {error && <p className="error" role="alert">{error}</p>}
      {rows === null ? <p className="muted">Loading…</p> : rows.length === 0 ? (
        <p className="empty">No scripts yet. Add one, or <button className="link" onClick={importStarter}>import the nine shipped with the site</button>.</p>
      ) : (
        <div className="list">
          {rows.map((r) => (
            <div className="rowitem" key={r.id}>
              <strong>{r.name}</strong>
              <span className="muted">{r.controls} features</span>
              <button className="link" onClick={() => toggle(r)}>{r.published ? 'Hide' : 'Show'}</button>
              <button className="link" onClick={() => setEditing(r)}>Edit</button>
              <button className="link danger" onClick={() => remove(r)}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    setIsAdmin(null)
    if (!session) return
    supabase!.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle().then(({ data }) => setIsAdmin(!!data))
  }, [session?.user.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!supabase) return (
    <div className="page narrow">
      <PageHead title="Admin not connected" />
      <ol className="steps">
        <li>Create a Supabase project and run <code>supabase/migrations/0001_init.sql</code> in its SQL editor.</li>
        <li>Copy <code>.env.example</code> to <code>.env.local</code> and fill in the project URL and anon key.</li>
        <li>Create your login under Authentication, then add it to the <code>admins</code> table (the SQL file shows how).</li>
      </ol>
    </div>
  )
  if (session === undefined) return <p className="page muted">Loading…</p>

  if (!session) {
    async function signIn(e: FormEvent<HTMLFormElement>) {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      const { error } = await supabase!.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) })
      setError(error ? 'That email and password do not match an account.' : '')
    }
    return (
      <form className="page narrow editor" onSubmit={signIn}>
        <PageHead title="Admin sign in" />
        <label><span>Email</span><input name="email" type="email" autoComplete="username" required /></label>
        <label><span>Password</span><input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary">Sign in</button>
      </form>
    )
  }

  return (
    <div className="page narrow">
      <PageHead title="Admin scripts"><button className="btn" onClick={() => supabase!.auth.signOut()}>Sign out</button></PageHead>
      {isAdmin === null ? <p className="muted">Checking access…</p>
        : !isAdmin ? <p className="error">This account is signed in but is not in the admins table, so it cannot change anything.</p>
          : <Manager />}
    </div>
  )
}
