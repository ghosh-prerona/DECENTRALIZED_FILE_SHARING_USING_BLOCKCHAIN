'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Nav } from '../../components/Nav';
import { api, API_URL } from '../../lib/api';
import { currentUser, token } from '../../lib/auth';

type Proposal = { id: string; actionType: string; target?: string; status: string; safeTxHash?: string; createdAt: string };

export default function Admin() {
  const r = useRouter();
  const [actions, setActions] = useState<Proposal[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({ action: '', target: '', value: '0', data: '0x' });

  async function load() {
    try {
      if (currentUser()?.role !== 'ADMIN') { r.replace('/dashboard'); return; }
      setActions((await api('/api/governance/proposals', { token: token() || undefined })).actions || []);
      setHealth(await fetch(`${API_URL}/health`).then((x) => x.json()));
    } catch (e: any) { setError(e.message); }
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function propose(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setMsg('');
    try {
      const res = await api('/api/governance/proposals', { method: 'POST', token: token() || undefined, body: JSON.stringify(form) });
      setMsg(res.enabled === false ? 'Draft saved. Safe is not configured on the server, so nothing was proposed on-chain.' : `Proposed to Safe (${res.safeTxHash}). Owners must sign to execute.`);
      await load();
    } catch (err: any) { setError(err.message); }
  }

  return (
    <>
      <Nav />
      <main className="dashboard">
        <h1>Administration</h1>
        {error && <p className="error" role="alert">{error}</p>}
        {msg && <p className="success" role="status">{msg}</p>}
        <section className="card"><h2>System health</h2><pre>{JSON.stringify(health, null, 2)}</pre></section>

        <section className="card">
          <h2>New governance proposal</h2>
          <form className="form" onSubmit={propose}>
            <label htmlFor="action">Action name</label>
            <input id="action" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} required maxLength={100} />
            <label htmlFor="target">Target contract / address</label>
            <input id="target" placeholder="0x…" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} required />
            <label htmlFor="value">Value (wei)</label>
            <input id="value" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} pattern="\d+" required />
            <label htmlFor="data">Calldata (hex)</label>
            <input id="data" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} required />
            <button>Create proposal</button>
          </form>
        </section>

        <section className="card">
          <h2>Governance proposals</h2>
          <ul className="logs">
            {actions.map((a) => <li key={a.id}><b>{a.actionType}</b> — {a.status} <span>{new Date(a.createdAt).toLocaleString()}</span></li>)}
            {!actions.length && <li className="muted">No proposals.</li>}
          </ul>
        </section>
      </main>
    </>
  );
}
