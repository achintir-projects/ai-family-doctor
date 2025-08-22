# AI Family Doctor — Starter Pack

This repo contains a production-ready system prompt, schemas, red-flag rules, workflow diagram, compliance notes, and output templates for a household virtual GP.

Files
- AI_Family_Doctor_System_Prompt.md — master prompt for your assistant runtime
- Profile.schema.json — JSON Schema for member profiles and consents
- RedFlags.json — emergency triggers and actions
- TriageFlow.mmd — Mermaid diagram of the end-to-end workflow
- Output_Templates.md — templates for summaries, PDFs, dashboards, alerts
- Compliance.md — HIPAA/GDPR/security implementation notes

How to Use
1) Copy the text from AI_Family_Doctor_System_Prompt.md into your assistant’s system message.
2) Store member profiles conforming to Profile.schema.json in your secure backend. Enforce RBAC from relationships[].
3) Implement intake and triage per TriageFlow.mmd. On red flags, show the emergency message and stop.
4) Generate user-facing content with Output_Templates.md. Always include the disclaimer.
5) Follow Compliance.md for encryption, access control, audit, and data subject rights.

Notes
- Do not diagnose or prescribe. Present differentials with likelihood and advise next steps.
- Localize units and references. Cite CDC/WHO/USPSTF or local equivalents for preventive care.
- Keep a visible disclaimer on every user-visible output.
