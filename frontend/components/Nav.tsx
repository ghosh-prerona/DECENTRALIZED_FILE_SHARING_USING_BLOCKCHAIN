'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { currentUser, logout, AuthUser } from '../lib/auth';

export function Nav() {
  const r = useRouter();
  // Read the session after mount so server and first client render match (no hydration mismatch).
  const [u, setU] = useState<AuthUser | null>(null);
  useEffect(() => setU(currentUser()), []);

  return (
    <header className="nav">
      <div><b>DecentraCloud</b><span className="muted">{u ? `${u.name} · ${u.role}` : ''}</span></div>
      <div>
        <button className="linkbtn" onClick={() => r.push('/dashboard')}>Files</button>
        {u?.role === 'ADMIN' && <button className="linkbtn" onClick={() => r.push('/admin')}>Admin</button>}
        <button className="linkbtn" onClick={() => { logout(); r.push('/login'); }}>Logout</button>
      </div>
    </header>
  );
}
