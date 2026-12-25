import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ClipboardCheck, FileText, Handshake, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { I18nContext, translations, type Lang } from './lib/i18n';
import { Agreement, type AgreementResult } from './pages/Agreement';
import { Apply, WHATSAPP_NUMBER } from './pages/Apply';
import { getApplicationByApplicationId, getAdminApplications, reviewApplication, setDocumentsReceived, signInPartnershipAdmin, signOutPartnershipAdmin, type DoctorApplication } from './lib/dataStore';
import './doctor-partnership.css';

type Stage = 'home' | 'agreement' | 'apply' | 'preview' | 'status' | 'admin';
const words = {
  en: { title:'Doctor Partnership Portal', subtitle:'Join the Prime Health Consultation professional network.', start:'Start partnership application', track:'Track an existing application', agreement:'Partnership agreement', application:'Doctor application', status:'Application tracking', admin:'Application review', flow:'Application journey', steps:['Read the partnership agreement','Complete your professional profile','Review your details before secure submission'], previewTitle:'Application submitted successfully', previewText:'Your application has been securely submitted. Your reference is saved on this device; keep it to track the status from this browser session.', ref:'Application reference', home:'Back to portal', statusTitle:'Application status lookup', statusText:'Enter your application reference and use the same browser session used to submit it. Only that session or an authorized administrator can view the application status.', adminTitle:'Administrative review is protected', adminText:'The review queue, document verification, approval/rejection, requests for additional information, and doctor publishing remain disabled until server-verified administrator authorization is implemented.', restart:'Start another application' },
  ar: { title:'بوابة شراكة الأطباء', subtitle:'انضم إلى الشبكة المهنية لبرايم هيلث للاستشارات.', start:'ابدأ طلب الشراكة', track:'متابعة طلب سابق', agreement:'اتفاقية الشراكة', application:'طلب الطبيب', status:'متابعة الطلب', admin:'مراجعة الطلبات', flow:'مراحل تقديم الطلب', steps:['قراءة اتفاقية الشراكة','إكمال الملف المهني','مراجعة البيانات قبل الإرسال الآمن'], previewTitle:'تم إرسال الطلب بنجاح', previewText:'تم إرسال طلبك بأمان. حُفظ الرقم المرجعي على هذا الجهاز، ويمكنك الرجوع إليه لمتابعة الحالة من جلسة المتصفح نفسها.', ref:'الرقم المرجعي للطلب', home:'العودة إلى البوابة', statusTitle:'الاستعلام عن حالة الطلب', statusText:'أدخل الرقم المرجعي واستخدم جلسة المتصفح نفسها التي أرسلت منها الطلب. لا يمكن عرض حالة الطلب إلا من الجلسة نفسها أو بواسطة مدير مخوّل.', adminTitle:'المراجعة الإدارية محمية', adminText:'قائمة المراجعة والتحقق من المستندات والموافقة أو الرفض وطلب معلومات إضافية ونشر ملفات الأطباء تظل معطلة حتى تنفيذ صلاحيات إدارية موثوقة يمكن التحقق منها خادمياً.', restart:'بدء طلب آخر' },
  so: { title:'Bogga Iskaashiga Dhakhaatiirta', subtitle:'Ku soo biir shabakadda xirfadeed ee Prime Health Consultation.', start:'Bilow codsiga iskaashiga', track:'La soco codsi hore', agreement:'Heshiiska iskaashiga', application:'Codsiga dhakhtarka', status:'La socodka codsiga', admin:'Dib u eegista codsiyada', flow:'Habka codsiga', steps:['Akhri heshiiska iskaashiga','Buuxi xogtaada xirfadeed','Hubi xogta ka hor gudbinta ammaan ah'], previewTitle:'Codsiga si guul leh ayaa loo gudbiyey', previewText:'Codsigaaga si ammaan ah ayaa loo gudbiyey. Lambarka tixraaca waxaa lagu kaydiyey qalabkan si aad ula socoto xaaladda adigoo isticmaalaya isla browser-ka.', ref:'Lambarka tixraaca codsiga', home:'Ku noqo bogga', statusTitle:'Hubinta xaaladda codsiga', statusText:'Geli lambarka tixraaca codsiga adigoo isticmaalaya isla browser-kii aad ku gudbisay. Adiga oo keliya isla fadhigaas ama maamule la oggolaaday ayaa arki kara xaaladda.', adminTitle:'Dib-u-eegista maamulka waa la ilaaliyey', adminText:'Liiska codsiyada, hubinta dukumentiyada, oggolaanshaha/diidmada, codsiga xog dheeraad ah iyo daabacaadda dhakhaatiirta waa la joojiyey ilaa la hirgeliyo xaqiijin maamul oo server-ku hubiyo.', restart:'Bilow codsi kale' }
};

export default function DoctorPartnershipExperience({ initialStage = 'home' }: { initialStage?: Stage }) {
  const host = useLanguage();
  const lang = host.lang as Lang;
  const t = translations[lang] || translations.en;
  const [stage, setStage] = useState<Stage>(initialStage);
  const [agreement, setAgreement] = useState<AgreementResult | null>(null);
  const [draft, setDraft] = useState<DoctorApplication | null>(null);
  const [lookupId, setLookupId] = useState(() => { try { return localStorage.getItem('phc_doctor_partnership_last_application_id') || ''; } catch { return ''; } });
  const [lookupResult, setLookupResult] = useState<DoctorApplication | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminUser, setAdminUser] = useState('');
  const [adminApps, setAdminApps] = useState<DoctorApplication[]>([]);
  const [adminError, setAdminError] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const w = words[lang] || words.en;
  const whatsappUrl = useMemo(() => {
    if (!draft) return '';
    const messageLang = ((draft.language || draft.agreementLanguage || lang) as Lang);
    const message = translations[messageLang] || translations.en;
    const lines = [
      '*Prime Health Consult — Doctor Partnership Application*',
      '',
      message.waMessageReq,
      '',
      `*${message.appIdLabel}:* ${draft.applicationId}`,
      `*${message.fullName}:* ${draft.fullName}`,
      `*${message.specialty}:* ${draft.specialty}`,
      `*${message.country}:* ${draft.country}`,
      `*${message.phone}:* ${draft.phone}`,
      '',
      message.waMessageDocs,
      '',
      `1) ${message.doc1}`,
      `2) ${message.doc2}`,
      `3) ${message.doc3}`,
      `4) ${message.doc4}`,
      `5) ${message.doc5}`,
      `6) ${message.doc6}`,
    ].join('\\n');
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines)}`;
  }, [draft, lang]);
  useEffect(() => {
    if (stage !== 'preview' || !draft || !whatsappUrl) return;
    const timer = window.setTimeout(() => window.open(whatsappUrl, '_blank', 'noopener,noreferrer'), 1800);
    return () => window.clearTimeout(timer);
  }, [stage, draft?.applicationId, whatsappUrl]);
  const value = { lang, setLang: (next: Lang) => host.setLang(next), t: (key: string) => t[key] || translations.en[key] || key, dir: host.dir };
  const button = 'inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50';
  const secondary = 'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 px-5 py-3 font-semibold text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800';
  return <I18nContext.Provider value={value}>
    <main dir={host.dir} className="min-h-screen bg-gray-50 py-8 dark:bg-gray-950 sm:py-12">
      <div className="mx-auto max-w-5xl px-4">
        <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-cyan-700 p-7 text-white shadow-xl sm:p-10">
          <div className="mb-6 flex items-center gap-3"><img src="/prime-health-app-icon.png" alt="Prime Health Consultation" className="h-12 w-12 rounded-xl bg-white object-contain p-1" /><span className="text-sm font-semibold text-teal-100">Prime Health Consultation</span></div>
          <div className="inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs">{lang.toUpperCase()} · Doctor Partnership</div>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-5xl">{w.title}</h1><p className="mt-4 max-w-2xl leading-8 text-teal-50">{w.subtitle}</p>
        </header>

        <nav aria-label="Doctor partnership navigation" className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <button type="button" onClick={() => setStage('home')} className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${stage === 'home' ? 'bg-teal-700 text-white' : 'text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800'}`}>Home</button>
          <button type="button" onClick={() => setStage('agreement')} className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${stage === 'agreement' || stage === 'apply' ? 'bg-teal-700 text-white' : 'text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800'}`}>Apply</button>
          <a href="https://doctor-partnership-phc-application.pages.dev/?utm_source=chatgpt.com#admin" target="_blank" rel="noopener noreferrer" className="rounded-xl px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800">Admin</a>
        </nav>

        {stage === 'home' && <>
          <section className="mt-7 grid gap-4 md:grid-cols-3">
            {[{Icon:Handshake,title:w.agreement,desc:w.steps[0]},{Icon:FileText,title:w.application,desc:w.steps[1]},{Icon:ClipboardCheck,title:w.status,desc:w.steps[2]}].map(({Icon,title,desc})=><article key={title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"><Icon className="h-6 w-6 text-teal-700 dark:text-teal-400"/><h2 className="mt-3 font-bold text-gray-900 dark:text-white">{title}</h2><p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-400">{desc}</p></article>)}
          </section>
          <section className="mt-7 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"><h2 className="text-xl font-bold text-gray-900 dark:text-white">{w.flow}</h2><ol className="mt-5 grid gap-3 md:grid-cols-3">{w.steps.map((s,i)=><li key={s} className="flex items-start gap-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-800"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 font-bold text-white">{i+1}</span><span className="text-sm leading-6 text-gray-700 dark:text-gray-200">{s}</span></li>)}</ol><div className="mt-6 flex flex-col gap-3 sm:flex-row"><button className={button} onClick={()=>setStage('agreement')}>{w.start}<ArrowRight className="h-4 w-4"/></button><button className={secondary} onClick={()=>setStage("status")}>{w.track}</button></div><div className="mt-4"><Link to="/doctor-partnership/status" className="text-sm font-semibold text-teal-700 underline dark:text-teal-300">{w.track} →</Link></div></section>
          <div className="mt-4 flex flex-wrap gap-3"><a href="https://doctor-partnership-phc-application.pages.dev/?utm_source=chatgpt.com#admin" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-teal-700 underline dark:text-teal-400">Admin</a></div>
        </>}

        {stage === 'agreement' && <section className="mt-4"><div className="mb-4 flex items-center justify-between"><button className={secondary} onClick={()=>setStage('home')}><ArrowLeft className="h-4 w-4"/>{w.home}</button><span className="text-xs text-gray-500">1 / 2</span></div><div className="doctor-partnership-content"><Agreement onContinue={(result)=>{setAgreement(result);setStage('apply');window.scrollTo({top:0,behavior:'smooth'});}}/></div></section>}

        {stage === 'apply' && agreement && <section className="mt-4"><div className="mb-4 flex items-center justify-between"><button className={secondary} onClick={()=>setStage('agreement')}><ArrowLeft className="h-4 w-4"/>{w.agreement}</button><span className="text-xs text-gray-500">2 / 2</span></div><div className="doctor-partnership-content"><Apply agreement={agreement} onBackToAgreement={()=>setStage('agreement')} onSuccess={(app)=>{setDraft(app);setLookupId(app.applicationId);try{localStorage.setItem('phc_doctor_partnership_last_application_id',app.applicationId);}catch{}setStage('preview');window.scrollTo({top:0,behavior:'smooth'});}}/></div></section>}

        {stage === 'preview' && draft && <section className="mt-8 rounded-3xl border border-amber-300 bg-amber-50 p-6 dark:border-amber-900 dark:bg-amber-950/30 sm:p-9"><ShieldCheck className="h-9 w-9 text-amber-700 dark:text-amber-400"/><h2 className="mt-4 text-2xl font-extrabold text-amber-950 dark:text-amber-100">{w.previewTitle}</h2><p className="mt-3 leading-7 text-amber-900 dark:text-amber-100/80">{w.previewText}</p><div className="mt-5 rounded-xl border border-amber-300/70 bg-white/70 p-4 dark:bg-black/20"><div className="text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">{w.ref}</div><div className="mt-1 break-all font-mono text-lg font-bold text-gray-900 dark:text-white">{draft.applicationId}</div><p className="mt-2 text-sm text-amber-900 dark:text-amber-100/80">{draft.professionalName} · {draft.specialty}</p></div><div className="mt-6 flex flex-wrap gap-3"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white shadow-sm hover:bg-[#1ebe5b]">{(translations[((draft.language || draft.agreementLanguage || lang) as Lang)] || translations.en).openWhatsapp}</a><button className={secondary} onClick={()=>setStage('status')}>{w.track}</button><button className={button} onClick={()=>{setDraft(null);setAgreement(null);setStage('home')}}>{w.restart}</button></div></section>}

        {stage === 'status' && <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{w.statusTitle}</h2>
          <p className="mt-3 leading-7 text-gray-600 dark:text-gray-300">{w.statusText}</p>
          <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={async e=>{e.preventDefault();setLookupError('');setLookupResult(null);try{const result=await getApplicationByApplicationId(lookupId.trim());if(!result) setLookupError(t.notFound);else setLookupResult(result);}catch(err){setLookupError(err instanceof Error?err.message:t.notFound);}}}>
            <input value={lookupId} onChange={e=>setLookupId(e.target.value)} required placeholder="PHC-…" dir="ltr" autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-500 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-400"/>
            <button className={button} type="submit">{t.checkStatus}</button>
          </form>
          {lookupError && <p className="mt-3 text-sm text-red-600">{lookupError}</p>}
          {lookupResult && <div className="mt-5 rounded-xl border border-gray-200 p-4 dark:border-gray-700"><div className="font-bold text-gray-900 dark:text-white">{lookupResult.professionalName} · {lookupResult.specialty}</div><div className="mt-2 text-sm text-gray-600 dark:text-gray-300">{t.appIdLabel}: {lookupResult.applicationId}</div><div className="mt-2 font-semibold">{t.statusLabel}: {({pending:t.filterPending,approved:t.filterApproved,rejected:t.filterRejected,needs_info:t.filterNeedsInfo} as Record<string,string>)[lookupResult.status] || lookupResult.status}</div>{lookupResult.adminNote && <p className="mt-2 text-sm">{lookupResult.adminNote}</p>}</div>}
          <button className={secondary+' mt-5'} onClick={()=>setStage('home')}><ArrowLeft className="h-4 w-4"/>{w.home}</button>
        </section>}

        {stage === 'admin' && <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t.adminTitle}</h2>
          {!adminUser ? <form className="mt-5 grid gap-3" onSubmit={async e=>{e.preventDefault();setAdminBusy(true);setAdminError('');try{const u=await signInPartnershipAdmin(adminEmail,adminPassword);setAdminUser(u.email);setAdminApps(await getAdminApplications());setAdminPassword('');}catch(err){setAdminError(err instanceof Error ? err.message : t.invalidLogin);}finally{setAdminBusy(false);}}}>
            <input type="email" autoComplete="username" required value={adminEmail} onChange={e=>setAdminEmail(e.target.value)} placeholder={t.adminEmail} className="rounded-xl border border-gray-300 bg-transparent px-4 py-3 dark:border-gray-700"/>
            <input type="password" autoComplete="current-password" required value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} placeholder={t.adminPassword} className="rounded-xl border border-gray-300 bg-transparent px-4 py-3 dark:border-gray-700"/>
            <button className={button} disabled={adminBusy} type="submit">{adminBusy ? t.checkingProfile : t.login}</button>
          </form> : <div className="mt-4 flex items-center justify-between gap-3"><span className="text-sm text-gray-600 dark:text-gray-300">{adminUser}</span><button className={secondary} onClick={async()=>{await signOutPartnershipAdmin();setAdminUser('');setAdminApps([]);}}>{t.logout}</button></div>}
          {adminError && <p className="mt-3 text-sm text-red-600">{adminError}</p>}
          {adminUser && <div className="mt-6 space-y-3">{adminApps.length===0?<p className="text-sm text-gray-500">{t.noApps}</p>:adminApps.map(app=><article key={app.applicationId} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"><div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-bold">{app.professionalName} — {app.specialty}</div><div className="mt-1 text-xs text-gray-500">{app.applicationId} · {app.email}</div><div className="mt-1 text-sm">{t.statusLabel}: {({pending:t.filterPending,approved:t.filterApproved,rejected:t.filterRejected,needs_info:t.filterNeedsInfo} as Record<string,string>)[app.status] || app.status}</div></div><div className="flex flex-wrap gap-2"><button className={secondary+' text-xs'} onClick={async()=>{try{await setDocumentsReceived(app,adminUser,!app.documentsReceived);setAdminApps(await getAdminApplications());}catch(err){setAdminError(err instanceof Error?err.message:t.saveDocVerification);}}}>{app.documentsReceived ? t.docsReceivedYes : t.docsReceivedNo}</button>{(['approved','needs_info','rejected'] as const).map(status=><button key={status} disabled={status==='approved'&&!app.documentsReceived} title={status==='approved'&&!app.documentsReceived?t.approveDisabledHint:''} className={secondary+' text-xs disabled:cursor-not-allowed disabled:opacity-40'} onClick={async()=>{const note=status==='needs_info'||status==='rejected'?window.prompt(t.enterNote):'';if((status==='needs_info'||status==='rejected')&&note===null)return;if(status==='needs_info'&&!note?.trim()){setAdminError(t.enterNote);return;}try{await reviewApplication(app,status,adminUser,note||'');setAdminApps(await getAdminApplications());}catch(err){setAdminError(err instanceof Error?err.message:t.adminTitle);}}}>{status==='approved'?t.approve:status==='needs_info'?t.requestInfo:t.reject}</button>)}</div></div><div className="mt-3 grid gap-1 text-sm text-gray-600 dark:text-gray-300"><span>{app.fullName} · {app.country}</span><span>{app.phone} · {app.whatsapp}</span><span>{app.email}</span><p className="whitespace-pre-wrap">{app.biography}</p><span>{t.docsReceivedTitle || t.docVerificationTitle}: {app.documentsReceived ? t.docsReceivedYes : t.docsReceivedNo}</span></div></article>)}</div>}
          <button className={secondary+' mt-5'} onClick={()=>setStage('home')}>{w.home}</button>
        </section>}
      </div>
    </main>
  </I18nContext.Provider>;
}
