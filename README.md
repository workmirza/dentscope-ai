# DentScope AI — dental radiograph detection prototype

Next.js prototype for image upload, server-side Roboflow inference, confidence filtering and bounding-box overlays.

## Setup
- Node.js 20+
- npm install
- Copy .env.example to .env.local and set Roboflow credentials
- npm run dev

## Vercel
Import this repository as a Next.js project. Add ROBOFLOW_API_KEY and ROBOFLOW_MODEL_ID under Project Settings → Environment Variables, then redeploy.

## Important limitations
No trained dental model is included. The app does not itself detect cavities. Connect a model trained and validated for the intended radiograph type and detection task. The displayed area percentage is the detected region relative to the whole image, not the percentage of a tooth affected. Tooth-level measurement requires validated tooth segmentation, lesion segmentation, mask matching and clinical validation.

This is an experimental engineering prototype, not a medical device or diagnostic product. Do not use its outputs to guide patient care. De-identify images, obtain appropriate permissions, review Roboflow data-processing terms, and assess applicable CDSCO requirements before any clinical pilot. DICOM, authentication, audit logging, secure storage and retention controls are not implemented.
