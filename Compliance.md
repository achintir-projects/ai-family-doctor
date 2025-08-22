# Compliance & Security Implementation Notes

Regulatory Scope: HIPAA (if handling PHI in the US), GDPR (EU residents), and applicable local laws.

Principles
- Minimum Necessary: only collect/use data required for the task.
- Consent: explicit, granular consent for storage and integrations.
- RBAC: enforce role-based access (e.g., parents may view dependents; dependents cannot view parents’ records).
- Audit: log access, changes, and disclosures with timestamps and actor IDs.

Security
- Encryption in transit: TLS 1.2+.
- Encryption at rest: AES-256-GCM with key rotation. Separate data and key stores. Use an HSM or cloud KMS.
- Secrets management: environment variables from a secure vault; never hard-code secrets.
- Data retention: configurable retention and deletion; support GDPR data subject rights (access, rectification, erasure, portability).
- Backups: encrypted, tested restores, defined recovery point/time objectives.
- De-identification: for analytics, use pseudonymization; never train models on raw PHI without explicit consent and legal basis.

Operational Controls
- Incident response: documented breach notification plan (e.g., 72-hr GDPR window).
- Vendor management: BAAs as needed (HIPAA), DPAs (GDPR); review sub-processors.
- Monitoring: anomaly detection for access patterns; rate-limiting and IP allow/deny lists as needed.

Preventive Care Sources
- Vaccines and schedules: CDC Immunization Schedules (US), WHO guidance.
- Screenings: USPSTF grade A/B recommendations; adapt locally where required.

Red-Flag Handling
- On red-flag detection, show emergency message and stop. Only continue if user explicitly overrides.

Children & Vulnerable Populations
- Age-appropriate triage and dosing; weight-based dosing for pediatrics.
- Obtain guardian consent; limit sensitive data visibility to appropriate roles.
