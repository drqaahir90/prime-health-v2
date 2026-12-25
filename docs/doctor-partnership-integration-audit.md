# Doctor Partnership Portal Integration Audit

Date: 2026-12-24

## Scope and repositories

This task is limited to exactly two code repositories:
- Host application: `drqaahir90/prime-health-v2`.
- Source UI/workflow: `drqaahir90/doctor-partnership-application-portal`.
- Work branch: `feature/doctor-partnership-portal-integration`.

No third application or unrelated project is part of this integration. The original portal and its existing backend are to remain untouched as a rollback/source reference unless a separate, explicit backend decision is made. No production files, database records, Firebase rules, or deployments have been changed.

## Verified host application architecture

- React 19 + Vite 7 + Tailwind CSS 4 + React Router 7.
- Public pages share `Layout`, `ThemeProvider`, and `LanguageProvider`.
- Existing language choices are English, Arabic, and Somali; Arabic sets RTL.
- Existing brand icon asset: `public/prime-health-app-icon.png`.
- The host database adapter in `src/lib/db.ts` does not currently include the portal's application workflow.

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

All these user-facing steps and the portal's custom design must be preserved. The host app should own the outer header/footer, navigation, language, theme, and brand identity. The portal should become a host route such as `/doctor-partnership`, not a second independent app shell or nested HashRouter.

## Integration constraints

1. The source portal currently uses a separate backend configuration from the host. That existing configuration and its data must not be changed or silently redirected as part of the UI integration.
2. The portal writes application records to its own `applications` collection; the host adapter does not currently include the portal workflow.
3. The portal has anonymous-auth initialization and an admin sign-in flow. Its data layer contains demo admin credentials and comments that production should use Firebase Auth plus server-verified authorization. Demo admin logic must not be carried into the host.
4. The repository trees do not contain authoritative deployed Firestore rules. Their live permissions have not been verified.
5. The portal approval path writes doctor profiles to its own `doctors` collection. The host also has a `doctors` collection, but schema compatibility and authorization have not been proven.
6. Hosting configuration must be verified independently before publishing; no deployment is authorized by this audit.

## Host admin security blocker

Source review of the host application's existing admin implementation found:
- `src/contexts/AuthContext.tsx` compares email and plaintext password against `admin_users` records returned through the client-side database cache.
- The session is stored in browser `localStorage` as `phc_current_user`; this code does not establish a Firebase Auth session or server-verified custom claim.
- Password reset writes the literal value `reset123` into the admin record.
- `src/lib/db.ts` includes `admin_users` among client-readable collections.
- This does not establish a trustworthy authorization boundary for partnership review. Application records and admin actions must not be exposed through this client-side role check.
- The source portal's demo admin constants and its own admin-document check are likewise not sufficient proof of production authorization.

This is a source-code finding, not a live penetration test. Deployed rules and authorization claims remain unverified.

## Controlled implementation sequence

1. Keep both repositories separate; preserve the source portal and its current backend untouched.
2. Port the portal's UI and workflow into a dedicated feature directory in the host repository. Remove the portal's outer Navbar/Footer and use the host shell.
3. Replace the portal's standalone hash navigation with host-owned routes while preserving application flow, status URLs, and browser back behavior.
4. Rebrand all portal marks with the host's `/prime-health-app-icon.png`; align colors, icons, typography, controls, cards, shadows, dark mode, and Arabic RTL with the host design system.
5. Keep public submission/status and administrative review data access behind a clearly separated adapter. Do not redirect data or enable writes against a new destination until the backend target and permissions are verified.
6. Before enabling admin review, replace plaintext-password/localStorage trust with Firebase Authentication and server-verifiable admin authorization; remove the hard-coded `reset123` behavior.
7. Only after authorization is verified, define least-privilege rules and an explicit data destination. Preserve existing records; any later migration requires export/import reconciliation and must not delete the source data.
8. Add the partnership review workflow to the verified protected host admin area.
9. Build and test agreement/signature, all form steps, persistence, status lookup, document checklist, review decisions, and doctor publication. Test Arabic RTL and dark mode.
10. Open a reviewed PR and deploy only after tests and backend/security verification pass.

## Current status

The integration branch and this audit exist. The two repositories have been inspected, but the portal UI has not yet been ported, backend data has not been moved, no rules have been changed, no PR has been opened, and nothing has been deployed. The next coding milestone is the isolated UI port; data access remains deliberately disabled from any unverified destination until its security boundary is confirmed.


## Implementation progress — 2026-12-24

A first host-native entry point has now been committed on the integration branch:
- Added `src/features/doctor-partnership/DoctorPartnershipPage.tsx` with English, Arabic, and Somali content, Arabic RTL via the host language provider, the host app icon, responsive host-compatible styling, and a transparent notice that submission/status/admin functions are not yet active.
- Registered the page at `/doctor-partnership` inside the existing React Router and wrapped it in the existing host `Layout`.
- Added a Doctor Partnership navigation item with a Lucide `Handshake` icon; it appears in the existing desktop and mobile navigation generated from the shared nav list.
- The source portal repository remains unchanged.

This is an initial route/navigation milestone only. It is not the completed portal port: the source agreement, scroll gate, typed/drawn signature, multi-step application, confirmation, status lookup, and review workflow have not yet been migrated. No backend reads/writes or admin review actions are enabled.

Verification limitation: the branch's latest commit has no associated GitHub Actions workflow run, and the repository's available package scripts previously inspected expose build/preview but no test script. A local Vite build has not been run through the connected GitHub interface. Therefore the code is committed but not yet build-verified; no PR or deployment has been performed.


## UI port milestone — verified 2026-12-24

The first usable host-integrated application journey has now been ported from the source portal:
- The original three-language translation dictionary and agreement text are included in the feature's isolated i18n module.
- The original agreement component is ported, including language selection, scroll-to-end gate, three mandatory acknowledgements, typed signature, and drawn signature using the ported canvas SignaturePad.
- The original three-step doctor application form and validation are ported, together with the TagInput component for language/service selections.
- The host's language provider supplies the selected language and direction; the host owns the shell, theme, and navigation.
- The feature uses the host Prime Health app icon and teal theme tokens. Its CSS is scoped to the feature and includes dark-mode adjustments.
- The standalone hash router, navbar, footer, portal Firebase configuration, portal Firestore adapter, demo admin credentials, and data subscriptions were not copied.
- The feature's data adapter is intentionally memory-only. Completing the form produces a session-only preview/reference and explicitly states that it was not submitted, uploaded, or stored. The reference is not a real application tracking number.
- Status lookup and administrative review are clearly marked unavailable. No application records are queried, no document approvals are executed, and no doctor profiles are published.
- The original source repository remains untouched.

### Build verification

A branch-specific GitHub Actions workflow was added at `.github/workflows/doctor-partnership-build.yml`. The latest run completed successfully:
- Workflow run: https://github.com/drqaahir90/prime-health-v2/actions/runs/51544846929
- Head commit tested: `d20821ef7e262873fb4dcf889fc9440a88ca6bed`
- `npm ci`: passed
- `npm run build`: passed

The earlier run failed on an incorrect relative import; the import was corrected and the subsequent build passed. The latest semantic-section adjustment was included in the successful run.

### Remaining blockers before production functionality

1. Define and approve the application data destination; do not assume the source portal's Firebase project or the host's existing Firestore collection is suitable.
2. Verify deployed Firestore rules and least-privilege access for anonymous applicants, authenticated users, and administrators.
3. Replace the host's current client-side plaintext-password/localStorage admin mechanism with Firebase Authentication and server-verifiable admin authorization before any review queue or decision action is enabled.
4. Implement secure submission, receipt/reference generation, status lookup, protected document handling, audit trail, document verification, approval/rejection/needs-info actions, and doctor profile publishing against the approved backend.
5. Port and test the complete administration/approved-profile presentation after the protected backend is ready.
6. Run end-to-end tests for Arabic RTL, English, Somali, dark mode, agreement gating, both signature modes, all form validations, and protected admin actions.

No PR has been opened, main has not been changed, and no production deployment has been made.


## Backend configuration review — 2026-12-24

A further repository-level check confirmed:
- The host app is configured for its own Firebase project.
- The original portal is configured for a different Firebase project.
- Neither repository tree contains a tracked `firestore.rules`, `storage.rules`, or equivalent deployable rules file.
- The repository contents therefore do not establish which deployed rules are currently active or whether anonymous submission, status lookup, document access, and admin review are safely constrained.

This reinforces the backend hold: do not point the portal at the host database, do not silently reuse or migrate the source backend, and do not enable submission/review until the data owner explicitly selects the destination and the live Firestore/Storage rules are inspected and tested. The UI-only integration and passing build remain valid; this is a separate production-readiness requirement.
