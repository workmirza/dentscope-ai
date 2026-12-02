# DentScope 0.3 — Interactive US-market product demonstration

## Demo objective
Let a US dental practice prospect experience a coherent sample workflow from patient worklist through consultation, imaging review, tooth context, clinician review and an editable note.

## Demo capabilities
- Public landing page with a launch-demo CTA.
- Synthetic US dental practice workspace and patient records.
- Complete synthetic encounter with a six-segment sample transcript.
- Browser-local audio capture gated by a consent checkbox.
- US Universal tooth chart with interactive tooth and surface selection.
- Illustrative synthetic bitewing graphic and image import for JPG/PNG/WebP.
- Explicitly labelled, pre-authored sample findings for a sample case only.
- Connected Roboflow inference path for user-provided test images when credentials are configured.
- Finding confirmation/dismissal controls.
- Structured note draft, editable text, source list and local TXT export.
- Patient-friendly explanation / patient-view page planned for the next UI iteration.
- Local batch import workflow for dataset testing.

## Important boundaries
Demo findings are pre-authored illustrative data, not the result of inference and not diagnosis. Uploaded images do not receive simulated findings. A connected model is called only on uploaded images with model credentials configured. The browser microphone recording stays local and is not transcribed. Local image imports are held in browser memory. No real patient data, PHI, or identifiable radiographs should be used.

## Production requirements
This demo is not HIPAA-ready or a medical device. Before real patient onboarding: implement authentication, organization isolation, secure database and object storage, access controls, audit logs, retention/deletion, backup/incident response, BAAs and vendor review, recording-consent workflows, EHR/PMS integration, DICOM support, external clinical validation, and FDA intended-use/regulatory assessment.

## Commercial pilot gate
Do not market diagnostic accuracy, caries detection performance, clinical outcome improvements, or automated diagnosis until supported by validated evidence and regulatory review. Present the current software as an interactive workflow demonstration only.
