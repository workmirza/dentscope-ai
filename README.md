# DentScope 0.3 — Interactive US dental workflow demonstration

DentScope is an encounter-centric clinical intelligence demo for US dental teams. It connects sample consultation context, imaging review, tooth charting, clinician review and editable clinical documentation in one browser workspace.

## Run
- Node.js 22+
- `npm install`
- `npm run dev`

## Demo route
- Public product landing: `/`
- Interactive workspace: `/workspace`

## What works in the demo
- Synthetic US dental practice and patient worklist.
- Sample patient encounter and consultation transcript.
- Browser-local audio recording gated by a consent confirmation checkbox.
- Universal #1–#32 tooth selection and surface selection.
- Illustrative synthetic bitewing radiograph and local JPG/PNG/WebP import.
- Pre-authored sample findings for the synthetic radiograph, explicitly labelled as demo output.
- Optional server-side Roboflow inference for uploaded test images when configured.
- Provider confirm/dismiss review actions.
- Editable sample clinical note and TXT export.
- Batch image import for local evaluation workflow.

## Configuration
For a connected research inference model, add:
- `ROBOFLOW_API_KEY`
- `ROBOFLOW_MODEL_ID`
- Optional `ROBOFLOW_CONFIDENCE` and `ROBOFLOW_OVERLAP`

Without credentials, the sample workflow still works. The sample findings are not actual model predictions.

## Strict limitations
- This is a product demonstration, not production clinical software or a medical device.
- No authentication, secure persistent patient database, practice isolation or secure image storage.
- Audio capture is local in the browser and not transcribed.
- Transcript and findings are synthetic demonstration content.
- Uploaded images remain in browser memory; no DICOM ingestion or Cornerstone viewer is included.
- No clinically validated dental model is included.
- No EHR/PMS integration, provider signature, secure audit trail or HIPAA compliance program.

Use synthetic or appropriately de-identified test images only. Never upload identifiable patient records to this demo. Do not use its output to diagnose or treat patients. Review applicable FDA requirements and HIPAA obligations before any real practice deployment.
