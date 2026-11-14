'use client'; import {useRouter} from 'next/navigation'; import {useEffect} from 'react'; import {token} from '../lib/auth';
export default function Home(){const r=useRouter();useEffect(()=>r.replace(token()?'/dashboard':'/login'),[r]);return <main className="center"><p>Loading DecentraCloud…</p></main>}
