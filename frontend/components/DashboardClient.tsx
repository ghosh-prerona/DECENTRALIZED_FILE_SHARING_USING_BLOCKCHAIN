'use client';
import { useEffect, useState } from 'react';
import { api, API_URL } from '../lib/api';
import { token } from '../lib/auth';

type FileItem = {
  id: string; originalName: string; size: number; mimeType: string; createdAt: string;
  contentHash?: string; storageProvider?: string; permission?: 'READ' | 'WRITE';
};
type AccessEntry = { id: string; permission: string; UserId: string; User?: { id: string; name: string; email: string } };
type Log = { id: string; action: string; createdAt: string };

export function DashboardClient() {
  const [owned, setOwned] = useState<FileItem[]>([]);
  const [shared, setShared] = useState<FileItem[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [access, setAccess] = useState<{ file: FileItem; entries: AccessEntry[] } | null>(null);
  const t = token();

  async function load() {
    if (!t) return;
    try {
      const f = await api('/api/files', { token: t });
      setOwned(f.owned || []);
      setShared(f.shared || []);
      setLogs((await api('/api/audit/me', { token: t })).logs || []);
    } catch (e: any) { setError(e.message); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function run(action: () => Promise<void>, success?: string) {
    setError(''); setMsg('');
    try { await action(); if (success) setMsg(success); await load(); }
    catch (e: any) { setError(e.message); }
  }

  async function upload(file: File) {
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    await run(async () => { await api('/api/files/upload', { method: 'POST', body: fd, token: t || undefined }); }, 'File uploaded. The backend scanned, encrypted and stored it.');
    setBusy(false);
  }

  const remove = (id: string) => {
    if (!confirm('Delete this file? Its encryption key is destroyed and it can no longer be recovered.')) return;
    return run(async () => { await api(`/api/files/${id}`, { method: 'DELETE', token: t || undefined }); setAccess(null); }, 'File deleted.');
  };

  const share = (id: string) => {
    const email = prompt('Recipient email address:');
    if (!email) return;
    const permission = (prompt('Permission: READ or WRITE', 'READ') || 'READ').toUpperCase();
    return run(async () => {
      await api(`/api/files/${id}/share`, { method: 'POST', token: t || undefined, body: JSON.stringify({ email, permission }) });
    }, 'Sharing permission updated.');
  };

  const manageAccess = (file: FileItem) => run(async () => {
    const res = await api(`/api/files/${file.id}/access`, { token: t || undefined });
    setAccess({ file, entries: res.permissions || [] });
  });

  const revoke = (file: FileItem, userId: string) => run(async () => {
    await api(`/api/files/${file.id}/access/${userId}`, { method: 'DELETE', token: t || undefined });
    const res = await api(`/api/files/${file.id}/access`, { token: t || undefined });
    setAccess({ file, entries: res.permissions || [] });
  }, 'Access revoked.');

  async function download(id: string, name: string) {
    await run(async () => {
      const res: Response = await api(`/api/files/${id}/download`, { token: t || undefined, raw: true });
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url; a.download = name; a.click();
      URL.revokeObjectURL(url);
    });
  }

  const table = (items: FileItem[], canManage: boolean) => (
    <div className="scroll">
      <table>
        <thead><tr><th>Name</th><th>Size</th><th>Storage</th>{!canManage && <th>Access</th>}<th>Created</th><th>Actions</th></tr></thead>
        <tbody>
          {items.map((f) => (
            <tr key={f.id}>
              <td>{f.originalName}</td>
              <td>{Number(f.size).toLocaleString()} B</td>
              <td>{f.storageProvider || '—'}</td>
              {!canManage && <td>{f.permission || 'READ'}</td>}
              <td>{new Date(f.createdAt).toLocaleString()}</td>
              <td>
                <button onClick={() => download(f.id, f.originalName)}>Download</button>
                {canManage && (<>
                  <button onClick={() => share(f.id)}>Share</button>
                  <button onClick={() => manageAccess(f)}>Access</button>
                  <button className="danger" onClick={() => remove(f.id)}>Delete</button>
                </>)}
              </td>
            </tr>
          ))}
          {!items.length && <tr><td colSpan={6} className="muted">No files yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <main className="dashboard">
      <section className="hero"><h1>Your secure files</h1><p>Files are scanned, encrypted with AES-256-GCM and stored by the backend; the browser never sees keys.</p></section>
      {error && <p className="error" role="alert">{error}</p>}
      {msg && <p className="success" role="status">{msg}</p>}

      <section className="card upload">
        <h2>Upload</h2>
        <input type="file" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
        <p className="muted">{busy ? 'Uploading…' : 'Maximum size is set by the server (default 10 MB).'}</p>
      </section>

      <section className="card"><h2>My files</h2>{table(owned, true)}</section>

      {access && (
        <section className="card">
          <h2>Access to “{access.file.originalName}”</h2>
          <ul className="logs">
            {access.entries.map((p) => (
              <li key={p.id}>
                <b>{p.User?.email || p.UserId}</b> <span>{p.permission}</span>
                <button className="danger" onClick={() => revoke(access.file, p.UserId)}>Revoke</button>
              </li>
            ))}
            {!access.entries.length && <li className="muted">Not shared with anyone.</li>}
          </ul>
          <button className="linkbtn" onClick={() => setAccess(null)}>Close</button>
        </section>
      )}

      <section className="card"><h2>Shared with me</h2>{table(shared, false)}</section>

      <section className="card">
        <h2>My audit activity</h2>
        <ul className="logs">
          {logs.slice(0, 20).map((l) => <li key={l.id}><b>{l.action}</b> <span>{new Date(l.createdAt).toLocaleString()}</span></li>)}
          {!logs.length && <li className="muted">No activity yet.</li>}
        </ul>
      </section>
      <footer className="muted">API: {API_URL}</footer>
    </main>
  );
}
