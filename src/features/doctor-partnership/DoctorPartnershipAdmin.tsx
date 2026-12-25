import { useEffect, useMemo, useState } from 'react';
import { Search, X, CheckCircle2, FileCheck2, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { deletePartnershipApplication, getAdminApplications, reviewApplication, setDocumentsReceived, signInPartnershipAdmin, signOutPartnershipAdmin, subscribeAdminApplications, type DoctorApplication, type ApplicationStatus, type DocumentsChecklist } from './lib/dataStore';

const DOCS: { key: keyof DocumentsChecklist; label: string }[] = [
  { key: 'professionalPhoto', label: 'Professional photo' },
  { key: 'medicalDegree', label: 'Medical degree' },
  { key: 'medicalLicense', label: 'Medical license' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'cv', label: 'CV' },
  { key: 'idOrPassport', label: 'ID / Passport' },
];
const emptyChecklist: DocumentsChecklist = { professionalPhoto:false, medicalDegree:false, medicalLicense:false, certificates:false, cv:false, idOrPassport:false };
const statusLabel: Record<ApplicationStatus,string> = { pending:'Pending', approved:'Approved', rejected:'Rejected', needs_info:'Needs information' };

export default function DoctorPartnershipAdmin() {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [admin,setAdmin]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [apps,setApps]=useState<DoctorApplication[]>([]);
  const [filter,setFilter]=useState<'all'|ApplicationStatus>('all');
  const [search,setSearch]=useState('');
  const [selected,setSelected]=useState<DoctorApplication|null>(null);
  const [note,setNote]=useState('');
  const [checklist,setChecklist]=useState<DocumentsChecklist>(emptyChecklist);
  const [received,setReceived]=useState(false);
  const [actionBusy,setActionBusy]=useState(false);
  const [deletingId,setDeletingId]=useState('');

  useEffect(()=>{ if(!admin) return; return subscribeAdminApplications(setApps,e=>setError(e.message)); },[admin]);
  useEffect(()=>{ if(!selected) return; const fresh=apps.find(a=>a.applicationId===selected.applicationId); if(fresh) setSelected(fresh); },[apps]);
  useEffect(()=>{ if(!selected) return; setChecklist(selected.documentsChecklist || emptyChecklist); setReceived(!!selected.documentsReceived); setNote(selected.adminNote || ''); },[selected?.applicationId]);

  const counts=useMemo(()=>({all:apps.length,pending:apps.filter(a=>a.status==='pending').length,approved:apps.filter(a=>a.status==='approved').length,rejected:apps.filter(a=>a.status==='rejected').length,needs_info:apps.filter(a=>a.status==='needs_info').length}),[apps]);
  const filtered=useMemo(()=>apps.filter(a=>(filter==='all'||a.status===filter)&&[a.fullName,a.professionalName,a.applicationId,a.specialty,a.country,a.email].some(v=>(v||'').toLowerCase().includes(search.toLowerCase()))),[apps,filter,search]);
  const allDocumentsVerified = DOCS.every(d => checklist[d.key]);

  async function login(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');try{const u=await signInPartnershipAdmin(email,password);setAdmin(u.email);setPassword('');}catch(err){setError(err instanceof Error?err.message:'Unable to sign in.');}finally{setBusy(false);}}
  async function logout(){await signOutPartnershipAdmin();setAdmin('');setApps([]);setSelected(null);}
  async function saveDocs(){if(!selected)return;if(received&&!allDocumentsVerified){setError('Complete every required document check before marking documents verified.');return;}setActionBusy(true);try{await setDocumentsReceived(selected,admin,received,checklist);setError('');}catch(err){setError(err instanceof Error?err.message:'Could not save verification.');}finally{setActionBusy(false);}}
  async function decide(status:ApplicationStatus){if(!selected)return;if(status==='approved'&&(!received||!allDocumentsVerified)){setError('Verify every required document and save the verification before approval.');return;}setActionBusy(true);try{await reviewApplication(selected,status,admin,note);setSelected(null);setError('');}catch(err){setError(err instanceof Error?err.message:'Could not update application.');}finally{setActionBusy(false);}}

  async function removeApplication(app:DoctorApplication){
    if(app.status==='approved') return;
    const confirmed=window.confirm('Permanently delete application '+app.applicationId+'? This cannot be undone.');
    if(!confirmed) return;
    setDeletingId(app.applicationId);setError('');
    try{await deletePartnershipApplication(app,admin);if(selected?.applicationId===app.applicationId)setSelected(null);}
    catch(err){setError(err instanceof Error?err.message:'Could not delete application.');}
    finally{setDeletingId('');}
  }
  const panel='rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900';
  const btn='rounded-xl px-3 py-2 text-sm font-semibold transition disabled:opacity-50';
  if(!admin) return <section className="mx-auto max-w-lg py-8"><div className={panel}><div className="mb-2 text-xs font-bold uppercase tracking-wider text-teal-700">Prime Health Consultation</div><h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">Doctor Partnership Administration</h1><p className="mt-2 text-sm text-gray-500">Secure administrator access to partnership applications.</p><form onSubmit={login} className="mt-6 grid gap-3"><label className="grid gap-1 text-sm font-medium">Administrator email<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="rounded-xl border border-gray-300 bg-transparent px-3 py-3 dark:border-gray-700"/></label><label className="grid gap-1 text-sm font-medium">Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="rounded-xl border border-gray-300 bg-transparent px-3 py-3 dark:border-gray-700"/></label>{error&&<p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}<button disabled={busy} className={btn+' bg-teal-700 py-3 text-white'}>{busy?'Signing in…':'Sign in'}</button></form></div></section>;

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-teal-700">Prime Health Consultation</p><h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">Doctor Partnership Applications</h1><p className="mt-1 text-sm text-gray-500">{apps.length} applications · {admin}</p></div><div className="flex gap-2"><button onClick={()=>getAdminApplications().then(setApps).catch(e=>setError(e.message))} className={btn+' border border-gray-300 dark:border-gray-700'}><RefreshCw className="mr-1 inline h-4 w-4"/>Refresh</button><button onClick={logout} className={btn+' bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-white'}><LogOut className="mr-1 inline h-4 w-4"/>Sign out</button></div></div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{(['all','pending','approved','rejected','needs_info'] as const).map(k=><button key={k} onClick={()=>setFilter(k)} className={'rounded-xl border p-3 text-left '+(filter===k?'border-teal-600 bg-teal-50 dark:bg-teal-950/30':'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900')}><div className="text-xs text-gray-500">{k==='all'?'All':statusLabel[k as ApplicationStatus]}</div><div className="text-2xl font-bold tabular-nums">{counts[k]}</div></button>)}</div>
    <div className={panel}><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-gray-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, reference, specialty, country or email" className="w-full rounded-xl border border-gray-300 bg-transparent py-2.5 pl-9 pr-3 dark:border-gray-700"/></div></div>
    {error&&<p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
    {filtered.length===0?<div className={panel+' py-12 text-center text-sm text-gray-500'}>No applications found.</div>:<div className="grid gap-3">{filtered.map(a=><article key={a.applicationId} className={panel+' flex flex-col gap-3 sm:flex-row sm:items-center'}><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-700 font-bold text-white">{(a.fullName||'?').charAt(0)}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b>{a.professionalName||a.fullName}</b><span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-bold uppercase dark:bg-gray-800">{statusLabel[a.status]}</span><span className={'rounded-full px-2 py-1 text-[10px] font-bold '+(a.documentsReceived?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-700')}>{a.documentsReceived?'Documents received':'Documents pending'}</span></div><p className="mt-1 text-sm text-gray-500">{a.specialty} · {a.country} · {a.email}</p><p className="mt-1 font-mono text-xs text-gray-400">{a.applicationId} · {a.submittedAt?new Date(a.submittedAt).toLocaleString():'Date unavailable'}</p></div><div className="flex shrink-0 gap-2"><button onClick={()=>setSelected(a)} className={btn+' bg-teal-700 text-white'}>View details</button>{a.status!=='approved'&&<button disabled={deletingId===a.applicationId} onClick={()=>removeApplication(a)} className={btn+' border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'} aria-label={'Delete '+a.applicationId}><Trash2 className="mr-1 inline h-4 w-4"/>{deletingId===a.applicationId?'Deleting…':'Delete'}</button>}</div></article>)}</div>}
    {selected&&<div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={()=>setSelected(null)}><div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-gray-950 sm:rounded-2xl" onClick={e=>e.stopPropagation()}><div className="sticky top-0 z-10 -mx-5 -mt-5 mb-4 flex items-center justify-between border-b border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950"><div><h2 className="text-xl font-extrabold">{selected.professionalName||selected.fullName}</h2><p className="font-mono text-xs text-gray-500">{selected.applicationId}</p></div><button onClick={()=>setSelected(null)} aria-label="Close"><X/></button></div>
      <div className="grid gap-3 sm:grid-cols-2">{[['Full name',selected.fullName],['Professional name',selected.professionalName],['Specialty',selected.specialty],['Qualification',selected.qualification],['Experience',selected.experience],['Country',selected.country],['Phone',selected.phone],['WhatsApp',selected.whatsapp],['Email',selected.email],['Medical license',selected.medicalLicense||'—'],['Medical council',selected.medicalCouncil||'—'],['Submitted',selected.submittedAt?new Date(selected.submittedAt).toLocaleString():'—']].map(([k,v])=><div key={k} className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900"><div className="text-[10px] font-bold uppercase text-gray-500">{k}</div><div className="mt-1 break-words text-sm">{v}</div></div>)}</div>
      <div className="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-900"><b className="text-sm">Biography</b><p className="mt-1 whitespace-pre-wrap text-sm">{selected.biography||'—'}</p></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{[['Languages',selected.languages],['Services',selected.services]].map(([label,items])=><div key={String(label)}><b className="text-sm">{String(label)}</b><p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{(items as string[]||[]).join(' · ')||'—'}</p></div>)}</div>
      <div className="mt-4 rounded-xl border border-gray-200 p-3 dark:border-gray-800"><b className="text-sm">Agreement & signature</b><p className="mt-1 text-xs text-gray-500">Accepted: {selected.agreementAccepted?'Yes':'No'} · Language: {(selected.agreementLanguage||'').toUpperCase()} · {selected.agreementAcceptedAt?new Date(selected.agreementAcceptedAt).toLocaleString():'Date unavailable'}</p>{selected.doctorSignatureType==='drawn'&&(selected.doctorSignature||selected.signatureDataUrl)?<img src={selected.doctorSignature||selected.signatureDataUrl} alt="Applicant signature" className="mt-2 max-h-28 rounded-lg border bg-white p-2"/>:<p className="mt-2 text-lg">{selected.doctorSignature||'—'}</p>}</div>
      <div className="mt-4 rounded-xl border border-gray-200 p-3 dark:border-gray-800"><div className="flex items-center gap-2"><FileCheck2 className="h-5 w-5 text-teal-700"/><b className="text-sm">Document verification</b></div><div className="mt-3 grid gap-2 sm:grid-cols-2">{DOCS.map(d=><label key={d.key} className="flex items-center gap-2 rounded-lg bg-gray-50 p-2 text-sm dark:bg-gray-900"><input type="checkbox" checked={!!checklist[d.key]} onChange={e=>{setChecklist(v=>({...v,[d.key]:e.target.checked}));if(!e.target.checked)setReceived(false);}}/>{d.label}</label>)}</div><label className="mt-3 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={received} disabled={!allDocumentsVerified} onChange={e=>setReceived(e.target.checked)}/>All required documents received and verified</label><button disabled={actionBusy} onClick={saveDocs} className={btn+' mt-3 bg-gray-900 text-white dark:bg-gray-700'}>{actionBusy?'Saving…':'Save document verification'}</button><p className="mt-2 text-xs text-gray-500">Verified by: {selected.documentsVerifiedBy||'—'} · {selected.documentsReceivedAt?new Date(selected.documentsReceivedAt).toLocaleString():'Not verified'}</p></div>
      {selected.status==='approved'&&<p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Approved by {selected.approvedBy||'—'} · {selected.approvedAt?new Date(selected.approvedAt).toLocaleString():'—'}</p>}
      <label className="mt-4 block text-sm font-semibold">Administrator note<textarea value={note} onChange={e=>setNote(e.target.value)} rows={3} className="mt-1 w-full rounded-xl border border-gray-300 bg-transparent p-3 dark:border-gray-700"/></label>
      {(!received||!allDocumentsVerified)&&<p className="mt-2 text-xs text-amber-700 dark:text-amber-300">Approval remains disabled until all six document checks are completed and saved.</p>}
      <div className="mt-4 flex flex-wrap gap-2"><button disabled={actionBusy||!received} onClick={()=>decide('approved')} className={btn+' bg-emerald-600 text-white'}><CheckCircle2 className="mr-1 inline h-4 w-4"/>Approve & publish doctor</button><button disabled={actionBusy} onClick={()=>decide('needs_info')} className={btn+' bg-amber-500 text-white'}>Request information</button><button disabled={actionBusy} onClick={()=>decide('rejected')} className={btn+' bg-red-600 text-white'}>Reject</button>{selected.whatsapp&&<a href={'https://wa.me/'+selected.whatsapp.replace(/[^0-9]/g,'')} target="_blank" rel="noopener noreferrer" className={btn+' bg-green-600 text-white'}>WhatsApp</a>}<button onClick={()=>setSelected(null)} className={btn+' border border-gray-300 dark:border-gray-700'}>Close</button></div>
    </div></div>}
  </section>;
}
