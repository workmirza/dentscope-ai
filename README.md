# DentScope 0.2 — US clinical workspace foundation

A design-led, encounter-centric dental clinical intelligence workspace. This release is a functional front-end foundation using synthetic demonstration data.

## Product principles
- US-first terminology and Universal tooth numbering
- Encounter-centric workflow rather than practice-management scheduling/billing
- Source-linked clinical concepts, with clinician review states
- Original images remain distinct from derived overlays
- AI outputs are not diagnoses and are not enabled unless a validated service is configured

## Included in 0.2
- Clinical worklist and synthetic encounter queue
- Encounter room with consent gate and browser-local audio capture
- Transcript example clearly marked synthetic
- Universal-numbering odontogram component from `react-advanced-odontogram`
- Local image import, image preview, zoom, brightness and contrast
- Dataset Lab for local image-batch workflow testing
- Editable local draft clinical note
- Premium light clinical UI inspired by the supplied Overjet reference, without copying its branding or artwork

## Open-source components
- `react-advanced-odontogram` — MIT; React tooth chart component. See THIRD_PARTY_NOTICES.md.
- Cornerstone3D/OHIF — evaluated as the future medical imaging engine; not yet integrated into this release.
- WhisperX — evaluated as a separate audio processing service; not yet integrated into this release.

## Run locally
Node.js 20+ recommended.

```bash
npm install
npm run dev
```

## Current limitations — do not use for patient care
- No authentication, organization isolation, database, secure storage, audit service or EHR integration.
- Audio capture is browser-local only. It is not uploaded or transcribed.
- Transcript content is synthetic demonstration content.
- Images remain in browser memory and are not securely persisted.
- No dental AI model is connected; no diagnostic inference is performed.
- DICOM support is not implemented in this UI release.
- No clinical note signature or legal medical record persistence.
- This is not HIPAA-ready and is not a medical device.

Use only synthetic or appropriately de-identified data in this release. Before a real US practice pilot, implement HIPAA security controls, appropriate BAAs, consent and recording-law workflows, secure retention, access control, audit logs, vendor review, and FDA regulatory assessment for intended functionality and claims.

## Optional Supabase backend foundation

The migration at `supabase/migrations/0001_initial_schema.sql` creates practice workspaces, memberships, patients, encounters, imaging metadata, annotations, clinical notes and audit events with tenant-scoped Row Level Security policies. Apply it only to a dedicated Supabase project after reviewing the policies and signing any required agreements.

This migration is not yet wired to the front-end. The current app remains a local demo until Supabase credentials, storage policies, authentication screens, signed URL handling, audit instrumentation and deployment configuration are added. Never enter identifiable patient information into the demo build.
