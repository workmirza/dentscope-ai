# DentScope 0.3 — Interactive US dental workflow demonstration

DentScope is an encounter-centric clinical intelligence demonstration for US dental teams. It connects sample consultation context, imaging review, tooth charting, clinician review, patient communication and editable clinical documentation in one browser workspace.

## Routes
- `/` — public product landing page.
- `/workspace` — interactive dental practice demonstration.

## Walkthrough
1. Open **Launch interactive demo**.
2. From Overview, select **Open demo encounter**.
3. In Encounter room, load the sample conversation and explore the Universal tooth chart.
4. Open Imaging review, run **sample analysis**, then confirm or dismiss the pre-authored sample findings.
5. Prepare the patient explanation.
6. Open Clinical notes and generate an editable encounter draft; export it as a text file.
7. Explore Patients, Dataset lab and Practice & team.

## What works
- Synthetic US dental practice, patient list and encounter workflow.
- Sample, timestamped provider/patient transcript with structured extracted concepts.
- Browser-local audio capture behind an explicit consent confirmation.
- Interactive Universal tooth selection (#1–#32) and surface selection.
- Illustrative synthetic bitewing radiograph with zoom, brightness/contrast and demo overlays.
- Local JPG, PNG and WebP image import.
- Clearly labelled, pre-authored sample findings for the built-in synthetic case, with confirm/dismiss review states.
- Optional server-side Roboflow inference for imported images when configured; model predictions are displayed as unverified suggestions.
- Patient-friendly explanation preview.
- Editable structured clinical note draft and TXT export.
- Batch image import for initial evaluation workflow.

## Research inference configuration
Add `ROBOFLOW_API_KEY` and `ROBOFLOW_MODEL_ID` in Vercel environment variables. Optional: `ROBOFLOW_CONFIDENCE`, `ROBOFLOW_OVERLAP`.

The built-in sample findings are not predictions and are not derived from the image. Uploaded images do not receive simulated findings. Actual connected-model results require a properly trained model and must be clinically evaluated before any clinical use.

## Important limitations — not for patient care
- This is an interactive product demonstration, not production clinical software or a medical device.
- No authentication, tenant-isolated database, secure persistent patient storage, protected image storage or secure audit service.
- Audio capture stays in the browser and is not transcribed.
- The sample transcript, patient profiles, imaging findings and practice data are synthetic.
- Uploaded images stay in browser memory. DICOM ingestion and Cornerstone3D are not implemented.
- No clinically validated dental AI model is bundled.
- No EHR/PMS integration, provider signature, legal clinical record persistence or HIPAA compliance program.
- The demo should only use synthetic or properly de-identified test images. Never upload identifiable patient records.

Before real US practice onboarding, implement authentication and organization isolation, security controls, storage and retention, audit logs, appropriate business associate agreements and vendor review, state-specific recording consent, EHR/PMS integrations, clinical validation, and FDA intended-use/regulatory assessment.
