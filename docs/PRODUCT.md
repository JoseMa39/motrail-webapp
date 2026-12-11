# Product — MotRail
## Vision
A B2B2C SaaS for independent vehicle repair workshops in Spain. Initial value: reduce phone calls and paperwork through visual quotations, AI-assisted dictation and customer approval via a link shared on WhatsApp. The long-term asset is a maintenance history with verifiable provenance, private by default and shareable with authorization.

The initial product experience uses Spanish (Spain, `es-ES`) across workshop and customer views, with terminology familiar to workshops in Spain and regional date, number and EUR formatting. See ADR 010.

## Users and goals
- Workshop receptionist/owner: register vehicles, prepare quotations and track repairs.
- Mechanic: mobile, camera and voice, minimal taps, confirmation of extracted data.
- Customer: review the exact quotation and approve or reject it without installing an app.
- Vehicle owner: access authorized service records and share history when appropriate.
- Buyer: access a shared report and understand coverage and provenance (future).

## Target workflow
Register vehicle and contact → draft a manual or assisted quotation → review and send link → approve a specific version → perform repair → close the actual intervention → add to history only with an appropriate legal basis and permissions.
An approved quotation does not prove that work was performed. A user-uploaded invoice is not equivalent to workshop certification. OCR does not establish identity or current ownership. Do not disclose the existence of private records by registration plate without authorization. Distinguish declared, documented and workshop-confirmed data; do not interpret gaps as fraud.

## Business and hypotheses
Pilot: Valdemoro/Pinto/Getafe. A €25/month Pro plan and €9.90–14.90 reports are hypotheses, not approved prices. Priorities: workshop retention and usage, quotation creation time, approval rate, completed repairs and authorized coverage. Minimize costs; avoid premature recurring licenses and services. No blockchain. Competition, market size, valuations, GDPR, DGT and external costs remain unverified. One-off report revenue is not ARR.

## Scope boundaries
Initial stage: workshop portal, not a full ERP, marketplace, tax invoicing system or native mobile app. No real personal data, live messaging or payments in the prototype. Separate quotation approval from optional consent for history; do not promise legal guarantees or certification without review. Security, retention, GDPR rights and processing agreements must be addressed before a real pilot.
