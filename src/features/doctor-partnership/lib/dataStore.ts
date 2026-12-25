import {
  collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp,
  setDoc, updateDoc, writeBatch, Timestamp, onSnapshot
} from 'firebase/firestore';
import {
  onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword,
  signOut, type User
} from 'firebase/auth';
import { partnershipAuth, partnershipAdminAuth, partnershipDb, partnershipAdminDb, partnershipAuthReady, partnershipAdminAuthReady } from './firebase';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';

export interface DoctorApplication {
  id?: string;
  applicationId: string;
  ownerUid?: string;
  fullName: string;
  professionalName: string;
  specialty: string;
  qualification: string;
  experience: string;
  country: string;
  phone: string;
  whatsapp: string;
  email: string;
  biography: string;
  languages: string[];
  services: string[];
  medicalLicense?: string;
  medicalCouncil?: string;
  signatureDataUrl: string;
  acceptedPolicies: boolean;
  acceptedAgreement: boolean;
  status: ApplicationStatus;
  adminNote?: string;
  submittedAt: number;
  language: string;
  agreementAccepted: boolean;
  agreementLanguage: string;
  agreementAcceptedAt: number;
  doctorSignature: string;
  doctorSignatureType: 'typed' | 'drawn';
  agreementChecks: { readUnderstood: boolean; agreePolicies: boolean; confirmAccurate: boolean };
  documentsReceived: boolean;
  documentsChecklist: {
    professionalPhoto: boolean; medicalDegree: boolean; medicalLicense: boolean;
    certificates: boolean; cv: boolean; idOrPassport: boolean;
  };
  documentsReceivedAt?: number;
  documentsVerifiedBy?: string;
  approvedAt?: number;
  approvedBy?: string;
  profilePublished?: boolean;
  websiteUrl?: string;
}

export interface DoctorProfile {
  applicationId: string; fullName: string; professionalName: string;
  specialty: string; qualification: string; experience: string; country: string;
  biography: string; languages: string[]; services: string[];
  approvedAt: number; approvedBy?: string; visible: boolean;
}

function makeId() {
  const token = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 20).toUpperCase()
    : Math.random().toString(36).slice(2, 14).toUpperCase() + Date.now().toString(36).toUpperCase();
  return `PHC-${token}`;
}

export function generateApplicationId() { return makeId(); }

async function ensureApplicant(): Promise<User> {
  await partnershipAuthReady;
  if (partnershipAuth.currentUser) return partnershipAuth.currentUser;
  const credential = await signInAnonymously(partnershipAuth);
  return credential.user;
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  return typeof value === 'number' ? value : 0;
}

export async function submitApplication(
  data: Omit<DoctorApplication, 'id' | 'submittedAt' | 'status' | 'ownerUid'>
): Promise<DoctorApplication> {
  const user = await ensureApplicant();
  const record: DoctorApplication = {
    ...data,
    ownerUid: user.uid,
    status: 'pending',
    submittedAt: Date.now(),
  };
  // Deterministic ID makes private status lookup possible without listing records.
  await setDoc(doc(partnershipDb, 'applications', record.applicationId), {
    ...record,
    submittedAt: serverTimestamp(),
  });
  return { ...record, id: record.applicationId };
}

export async function getApplicationByApplicationId(applicationId: string): Promise<DoctorApplication | null> {
  const user = await ensureApplicant();
  const snap = await getDoc(doc(partnershipDb, 'applications', applicationId));
  if (!snap.exists()) return null;
  const data = snap.data() as DoctorApplication;
  if (data.ownerUid !== user.uid) throw new Error('This application belongs to a different sign-in session.');
  return { ...data, id: snap.id, submittedAt: toMillis(data.submittedAt) };
}

export async function signInPartnershipAdmin(email: string, password: string) {
  await partnershipAdminAuthReady;
  const credential = await signInWithEmailAndPassword(partnershipAdminAuth, email.trim(), password);
  const admin = await getDoc(doc(partnershipAdminDb, 'admins', credential.user.email || email.trim()));
  if (!admin.exists() || admin.data().role !== 'admin') {
    await signOut(partnershipAdminAuth);
    throw new Error('This account is not authorized as a portal administrator.');
  }
  return { email: credential.user.email || email.trim(), uid: credential.user.uid };
}

export async function getAdminApplications(): Promise<DoctorApplication[]> {
  const user = partnershipAdminAuth.currentUser;
  if (!user?.email) throw new Error('Administrator sign-in required.');
  const admin = await getDoc(doc(partnershipAdminDb, 'admins', user.email));
  if (!admin.exists() || admin.data().role !== 'admin') throw new Error('Administrator access denied.');
  const result = await getDocs(query(collection(partnershipAdminDb, 'applications'), orderBy('submittedAt', 'desc')));
  return result.docs.map(s => {
    const data = s.data() as DoctorApplication;
    return { ...data, id: s.id, submittedAt: toMillis(data.submittedAt) };
  });
}

export async function reviewApplication(
  app: DoctorApplication, status: ApplicationStatus, adminEmail: string, note = ''
) {
  const user = partnershipAdminAuth.currentUser;
  if (!user?.email || user.email !== adminEmail) throw new Error('Administrator session expired.');
  const admin = await getDoc(doc(partnershipAdminDb, 'admins', user.email));
  if (!admin.exists() || admin.data().role !== 'admin') throw new Error('Administrator access denied.');
  const changes: Record<string, unknown> = { status, adminNote: note };
  if (status === 'approved') {
    changes.approvedAt = serverTimestamp();
    changes.approvedBy = adminEmail;
    changes.profilePublished = true;
    changes.websiteUrl = 'https://prime-health-consultion.pages.dev/';
  }
  // Commit approval and public-profile creation atomically. If either write fails,
  // Firestore rolls back both, preventing an approved request without its profile.
  const batch = writeBatch(partnershipAdminDb);
  batch.update(doc(partnershipAdminDb, 'applications', app.applicationId), changes);
  if (status === 'approved') {
    // The host website's Doctors page reads this same Firestore collection
    // using the Doctor schema (name, position, active, order, etc.).
    batch.set(doc(partnershipAdminDb, 'doctors', app.applicationId), {
      id: app.applicationId,
      name: app.professionalName || app.fullName,
      qualification: app.qualification,
      position: app.specialty,
      biography: app.biography,
      photo: '',
      certificates: [],
      serviceIds: [],
      socialLinks: [],
      order: 9999,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      applicationId: app.applicationId,
      fullName: app.fullName,
      professionalName: app.professionalName,
      specialty: app.specialty,
      experience: app.experience,
      country: app.country,
      languages: app.languages,
      approvedAt: serverTimestamp(),
      approvedBy: adminEmail,
      visible: true,
    });
  }
  await batch.commit();
}


export type DocumentsChecklist = { professionalPhoto: boolean; medicalDegree: boolean; medicalLicense: boolean; certificates: boolean; cv: boolean; idOrPassport: boolean };

export function subscribeAdminApplications(callback: (apps: DoctorApplication[]) => void, onError?: (error: Error) => void) {
  const user = partnershipAdminAuth.currentUser;
  if (!user?.email) throw new Error('Administrator sign-in required.');
  const adminRef = doc(partnershipAdminDb, 'admins', user.email);
  let unsubscribe: (() => void) | undefined;
  let cancelled = false;
  getDoc(adminRef).then(admin => {
    if (cancelled) return;
    if (!admin.exists() || admin.data().role !== 'admin') throw new Error('Administrator access denied.');
    unsubscribe = onSnapshot(query(collection(partnershipAdminDb, 'applications'), orderBy('submittedAt', 'desc')), snapshot => {
      callback(snapshot.docs.map(s => { const data = s.data() as DoctorApplication; return { ...data, id: s.id, submittedAt: toMillis(data.submittedAt) }; }));
    }, error => onError?.(error));
  }).catch(error => onError?.(error instanceof Error ? error : new Error(String(error))));
  return () => { cancelled = true; unsubscribe?.(); };
}

export async function setDocumentsReceived(app: DoctorApplication, adminEmail: string, received: boolean, checklist?: DocumentsChecklist) {
  const user = partnershipAdminAuth.currentUser;
  if (!user?.email || user.email !== adminEmail) throw new Error('Administrator session expired.');
  const admin = await getDoc(doc(partnershipAdminDb, 'admins', user.email));
  if (!admin.exists() || admin.data().role !== 'admin') throw new Error('Administrator access denied.');
  await updateDoc(doc(partnershipAdminDb, 'applications', app.applicationId), {
    documentsReceived: received,
    ...(checklist ? { documentsChecklist: checklist } : {}),
    documentsReceivedAt: received ? serverTimestamp() : null,
    documentsVerifiedBy: received ? adminEmail : null,
  });
}

export async function signOutPartnershipAdmin() { await signOut(partnershipAdminAuth); }
export function currentPartnershipUser() { return partnershipAuth.currentUser; }
export function observePartnershipAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(partnershipAuth, callback);
}


/** Permanently removes an unapproved application after re-verifying the admin role. */
export async function deletePartnershipApplication(app: DoctorApplication, adminEmail: string) {
  const user = partnershipAdminAuth.currentUser;
  if (!user?.email || user.email !== adminEmail) throw new Error('Administrator session expired.');
  if (app.status === 'approved') throw new Error('Approved applications cannot be deleted from this queue.');
  const admin = await getDoc(doc(partnershipAdminDb, 'admins', user.email));
  if (!admin.exists() || admin.data().role !== 'admin') throw new Error('Administrator access denied.');
  const batch = writeBatch(partnershipAdminDb);
  batch.delete(doc(partnershipAdminDb, 'applications', app.applicationId));
  await batch.commit();
}
