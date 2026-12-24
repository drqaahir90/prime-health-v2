import type { AgreementResult } from '../pages/Agreement';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'needs_info';
export interface DoctorApplication {
  id?: string;
  applicationId: string;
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
  submittedAt: number;
  language: string;
  agreementAccepted: boolean;
  agreementLanguage: string;
  agreementAcceptedAt: number;
  doctorSignature: string;
  doctorSignatureType: 'typed' | 'drawn';
  agreementChecks: AgreementResult['agreementChecks'];
  documentsReceived: boolean;
  documentsChecklist: {
    professionalPhoto: boolean; medicalDegree: boolean; medicalLicense: boolean;
    certificates: boolean; cv: boolean; idOrPassport: boolean;
  };
}

/** Creates a reference for the in-memory demonstration only; it is not persisted. */
export function generateApplicationId() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PHC-${stamp}-${random}`;
}

/**
 * Deliberately memory-only adapter. Do not connect Firestore/localStorage here
 * until the destination, rules, authentication and authorization are verified.
 */
export async function submitApplication(
  data: Omit<DoctorApplication, 'id' | 'submittedAt' | 'status'>
): Promise<DoctorApplication> {
  return { ...data, id: data.applicationId, submittedAt: Date.now(), status: 'pending' };
}
