# Accepted Defaults and Remaining Verification

The recommended defaults below are accepted, subject to the timeline, hosting, identity-migration, and design-reference amendments recorded in the architecture and phase documents. Items marked UNVERIFIED remain launch checks, not open product decisions.

| Question | Recommended default |
|---|---|
| Batch support | Course-level sessions for v1; nullable `batch_id` reserved for future batches |
| Instructor onboarding | Application form; administrator approval; no public/self-granted instructor role |
| Administrator creation | SQL Editor/trusted bootstrap only; never in UI |
| Languages | English UI now; i18n-ready structure; Hindi/Punjabi translation later |
| Certificates | Out of scope for v1 |
| Discussions/community | Out of scope for v1 |
| Refund policy | Manual administrator refund; no automated refunds |
| GST and invoices | Consult an accountant before paid production; test mode first |
| Live provider | Manual meeting-link adapter ships first; no paid provider until approved |
| Google Meet/Zoom API | Defer to optional Phase 9 after exact pricing and account requirements are verified |
| Recording storage | Bunny for existing paid lecture playback; R2/private signed storage for documents; Bunny exact region bill UNVERIFIED |
| Notifications | In-app database notifications; email provider deferred |
| Bot protection | Defer Turnstile unless a cost-free and privacy-reviewed option is approved |
| Caching | Add only after load test shows need |
| Deployment target | Preserve current Next/Supabase pattern; exact production host remains to be verified |
| Pricing | Store course prices as paise integers; migration name explicitly uses `price_paise` or compatibility view |

