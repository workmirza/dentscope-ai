# DentScope — product build sequence

## Product target
A dentist-facing clinical intelligence workspace for US independent dental practices and small groups. The initial sellable workflow is **radiograph review + clinician-confirmed findings + structured encounter note**, not a replacement for the practice-management system.

## Build tracks

### Track A — clinical imaging (highest priority)
- DICOM and common dental image ingestion, original image preservation, image metadata and study grouping.
- Cornerstone3D viewer with pan, zoom, window/level where applicable, measurements, annotations and keyboard shortcuts.
- Separate image layers: original, model overlay, clinician annotation.
- Tooth localization/numbering and lesion segmentation evaluated separately.
- Every model output records model/version, inference timestamp, confidence, source image and reviewer disposition.
- Never infer tooth-level affected percentage from a full-image bounding-box area.

### Track B — validated dental AI
- Assemble a legally usable, representative dental radiograph dataset with dentist-labelled ground truth.
- Split at patient level (not image level) to avoid leakage.
- Define tooth-level and lesion-level annotation guidelines and inter-rater review.
- Report sensitivity, specificity, precision, recall, calibration and confidence intervals by tooth, lesion type and image type.
- External validation across clinics, sensors, image quality and patient populations.
- Shadow-mode pilot; no autonomous diagnosis or treatment recommendation.
- Maintain model card, data provenance, versioned evaluation and rollback.

### Track C — encounter intelligence
- Consent-aware audio capture and transcription service.
- Speaker/time alignment; clinician correction of transcript.
- Clinical concepts linked to transcript timestamps and source passages.
- Structured note draft, editable by provider, with explicit sign-off.
- No note is signed or written to a legal record automatically.

### Track D — practice onboarding and security
- Auth, MFA, tenant isolation, RBAC, staff invitations and offboarding.
- Private object storage, encryption, retention/deletion workflows, signed URLs.
- Audit events for access, upload, export, annotation, note change and sign-off.
- Backups, incident response, access review, vulnerability management and vendor BAAs.
- EHR/PMS integration only after target customer workflow is established.

## Architecture direction
- Next.js/TypeScript: application and server-side API boundary.
- Supabase Postgres/Auth/Storage: candidate practice backend; use only after security architecture review and appropriate contractual setup.
- Cornerstone3D + DICOM image loader: browser imaging foundation.
- Separate Python inference service (Roboflow Inference or custom PyTorch service): model runtime, versioned separately from UI.
- Separate transcription worker: WhisperX or an appropriately contracted managed service.
- Background job queue for inference/transcription; idempotent jobs and retries.
- Observability without logging image pixels, raw audio or PHI.

## Current implementation status (branch 0.2)
- Worklist / encounter / local image viewer / local note draft / demo odontogram.
- Browser-local audio capture with explicit consent checkbox.
- Research inference endpoint can call a configured Roboflow model; not clinically validated.
- Supabase schema foundation with RLS and tenant-consistency constraints; front-end is not yet wired to it.
- No DICOM viewer integration, authentication, persistent storage, transcription, EHR/PMS connection or clinical model validation yet.

## Go-live gates
Do not onboard real patient data until all security, privacy, regulatory, clinical validation, vendor contracting and operational requirements have been reviewed by qualified counsel, security professionals and clinical leadership. HIPAA compliance is not achieved by using a particular cloud provider or enabling RLS alone.
