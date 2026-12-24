# Doctor Partnership Portal Integration Audit

Date: 2026-12-24

## Scope and repositories

- Host application: `drqaahir90/prime-health-v2` (default branch: `main`).
- Source portal: `drqaahir90/doctor-partnership-application-portal` (default branch: `master`).
- Work branch: `feature/doctor-partnership-portal-integration`.
- No production files, database records, Firebase rules, or deployments were changed during this audit.

## Verified host application architecture

- React 19 + Vite 7 + Tailwind CSS 4 + React Router 7.
- The host wraps its public pages in a shared `Layout`, `ThemeProvider`, and `LanguageProvider`.
- Existing language choices are English, Arabic, and Somali; Arabic sets RTL.
- Existing brand icon asset: `public/prime-health-app-icon.png`.
- Host Firestore project ID in `src/lib/firebase.ts`: `prime-health-consult`.
- Host database adapter in `src/lib/db.ts` currently lists `doctors`, `consultations`, and other core collections, but not the portal's `applications` collection.

## Verified source portal workflow

The portal includes:
- Home/intro page and application entry.
- Partnership agreement in English, Arabic, and Somali.
- Scroll-to-end gate, mandatory acknowledgements, typed or drawn signature.
- Multi-step doctor profile/application form with validation.
- Submission confirmation and application ID.
- Status lookup and approved state.
- Admin review, document verification checklist, approval/rejection/needs-info workflow, and doctor profile publishing.
- Existing translations, SignaturePad, TagInput, and bespoke application styles.

These functional steps must be preserved when embedded. The host app should own the outer header/footer, navigation, language, theme, and brand identity. The portal should become a host route such as `/doctor-partnership` with its own internal subroutes/state, not a second independent app shell or a nested HashRouter.

## Blocking integration findings

1. The portal's `src/lib/firebase.ts` points to Firebase project `medical-academic-app`; the host points to `prime-health-consult`. These are different databases.
2. The portal writes application records to Firestore collection `applications`; the host adapter does not currently include this collection.
3. The portal has its own anonymous-auth initialization and admin sign-in flow. Its data layer explicitly contains demo admin email/password constants and comments that production should use Firebase Auth + custom claims. That admin shortcut must not be carried into the host.
4. The visible source trees do not include a Firestore rules file for either repository. The actual deployed rules and collection permissions therefore remain unverified.
5. The portal's approval path writes doctor profiles into its own `doctors` collection. The host also uses a `doctors` collection, but the schema and rules have not been proven compatible.
6. The host is configured for the `prime-health-consult` Firebase project in its repository; do not confuse this with the separately deployed Cloudflare Pages hostname. Hosting configuration and current deployment target must be verified independently before publishing.

## Safe integration plan

1. Keep the original portal repository and Firebase project untouched as a rollback/source reference.
2. Port the portal's presentational components and workflow into a host feature directory; replace its root Navbar/Footer with the host Layout and shared providers.
3. Replace the portal's custom hash router with host-owned routes (or a MemoryRouter only for private subflow state), preserving application status URLs and browser back behavior.
4. Rebrand all portal headers/logo marks using the host's `/prime-health-app-icon.png`; map portal colors and component states to the host teal palette and dark-mode tokens. Use a consistent icon library already installed by the host.
5. Before switching writes, inspect deployed Firestore rules, admin identity/claims, existing portal data volume, and the host admin workflow. Define a dedicated host collection such as `doctor_partnership_applications` and explicit least-privilege rules only after this review.
6. Migrate existing portal applications with a verified export/import and reconciliation (counts + sample records); do not silently abandon the original collection.
7. Add the application review workflow to the existing protected host admin area, without demo credentials or public admin entry.
8. Build and test agreement/signature, all form steps, submission persistence, status lookup, admin review, document checklist, approval and doctor publication. Test both Arabic RTL and dark mode.
9. Open a reviewed PR and deploy only after tests and backend/security verification pass.

## Current status

Audit completed; integration branch created. Code migration, backend migration, Firestore rules changes, PR, and deployment have not yet been performed. The next required dependency is an authoritative review of both deployed Firestore security rules and the existing admin authentication/claims setup.
