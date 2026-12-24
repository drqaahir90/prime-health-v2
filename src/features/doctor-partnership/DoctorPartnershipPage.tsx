import { ClipboardCheck, FileText, HeartHandshake, ShieldCheck, Stethoscope } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

const messages = {
  en: { title: 'Doctor Partnership Portal', sub: 'Join the Prime Health Consultation professional network.', agreement: 'Partnership agreement', application: 'Doctor application', tracking: 'Application tracking', process: 'Partnership process', steps: ['Review the agreement and eligibility requirements', 'Complete your professional application', 'Submit credentials for review'], noticeTitle: 'Secure application services are being connected', notice: 'This section is now part of Prime Health Consultation. Submission, status lookup and administrative review will be enabled after the portal data service and access controls are verified. This page does not submit or store applications.', status: 'Portal integration in progress' },
  ar: { title: 'بوابة شراكة الأطباء', sub: 'انضم إلى الشبكة المهنية لبرايم هيلث للاستشارات.', agreement: 'اتفاقية الشراكة', application: 'طلب انضمام طبيب', tracking: 'متابعة الطلب', process: 'مراحل الشراكة', steps: ['مراجعة الاتفاقية ومتطلبات الأهلية', 'إكمال طلب البيانات المهنية', 'تقديم المؤهلات للمراجعة'], noticeTitle: 'يجري ربط خدمات تقديم الطلبات الآمنة', notice: 'أصبح هذا القسم جزءاً من برايم هيلث للاستشارات. سيتم تفعيل إرسال الطلبات والاستعلام عن الحالة والمراجعة الإدارية بعد التحقق من خدمة البيانات وضوابط الوصول. لا يتم إرسال أي طلب أو تخزينه من هذه الصفحة حالياً.', status: 'دمج البوابة قيد التنفيذ' },
  so: { title: 'Bogga Iskaashiga Dhakhaatiirta', sub: 'Ku soo biir shabakadda xirfadeed ee Prime Health Consultation.', agreement: 'Heshiiska iskaashiga', application: 'Codsiga dhakhtarka', tracking: 'La socodka codsiga', process: 'Habka iskaashiga', steps: ['Akhri heshiiska iyo shuruudaha', 'Buuxi xogtaada xirfadeed', 'Gudbi shahaadooyinka si loo hubiyo'], noticeTitle: 'Adeegyada codsiga ammaan ah waa la isku xirayaa', notice: 'Qaybtani hadda waxay ka tirsan tahay Prime Health Consultation. Gudbinta codsiga iyo la socodka xaaladda waxaa la hawlgelin doonaa marka la xaqiijiyo kaydinta xogta iyo oggolaanshaha amniga. Hadda wax codsi ah lama gudbinayo ama lama kaydinayo.', status: 'Isku darka bogga wuu socdaa' }
};

export default function DoctorPartnershipPage() {
  const { lang, dir } = useLanguage();
  const t = messages[lang] || messages.en;
  const cards = [
    { Icon: FileText, title: t.agreement },
    { Icon: HeartHandshake, title: t.application },
    { Icon: ClipboardCheck, title: t.tracking }
  ];
  return <main dir={dir} className="min-h-screen bg-gray-50 dark:bg-gray-950 py-10 sm:py-14">
    <div className="max-w-6xl mx-auto px-4">
      <header className="rounded-3xl bg-gradient-to-br from-teal-800 to-cyan-700 text-white p-8 sm:p-12 shadow-xl">
        <div className="flex items-center gap-3 mb-7"><img src="/prime-health-app-icon.png" alt="Prime Health Consultation" className="w-12 h-12 rounded-xl bg-white object-contain p-1" /><span className="text-sm text-teal-100">Prime Health Consultation</span></div>
        <span className="inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs">{t.status}</span>
        <h1 className="mt-5 text-3xl sm:text-5xl font-bold">{t.title}</h1><p className="mt-4 max-w-2xl text-lg leading-8 text-teal-50">{t.sub}</p>
      </header>
      <section className="grid md:grid-cols-3 gap-4 mt-8">{cards.map(({ Icon, title }) => <article key={title} className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-sm"><div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center"><Icon className="w-5 h-5" /></div><h2 className="mt-4 font-bold text-lg text-gray-900 dark:text-white">{title}</h2><p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{t.status}</p></article>)}</section>
      <section className="mt-10 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8"><div className="flex items-center gap-3"><Stethoscope className="w-6 h-6 text-teal-700 dark:text-teal-400" /><h2 className="text-xl font-bold text-gray-900 dark:text-white">{t.process}</h2></div><ol className="grid md:grid-cols-3 gap-4 mt-6">{t.steps.map((step, i) => <li key={step} className="flex gap-3 rounded-xl bg-gray-50 dark:bg-gray-800 p-4"><span className="w-8 h-8 shrink-0 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold">{i + 1}</span><span className="text-sm leading-6 text-gray-700 dark:text-gray-300">{step}</span></li>)}</ol></section>
      <aside className="mt-6 rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-6"><div className="flex gap-3"><ShieldCheck className="w-6 h-6 shrink-0 text-amber-700 dark:text-amber-400" /><div><h2 className="font-bold text-amber-950 dark:text-amber-200">{t.noticeTitle}</h2><p className="mt-2 text-sm leading-7 text-amber-900 dark:text-amber-100/80">{t.notice}</p></div></div></aside>
    </div>
  </main>;
}
