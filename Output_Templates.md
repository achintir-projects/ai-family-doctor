# Output Templates

## Consultation Summary (In-App)
- Member: {{name}} ({{dob}})
- Date: {{date}}
- Primary concerns: {{symptoms}}
- Onset/duration: {{onset}} / {{duration}}
- Vitals: {{vitals}}
- Likely causes: {{conditions_list}} (Low/Medium/High)
- Disposition: {{self_care|gp_appointment|urgent_care}}
- Recommendations:
  - Self-care: {{self_care_items}}
  - OTC guidance: {{otc_items}}
  - See a doctor if: {{escalation_triggers}}
- Interactions/Contraindications: {{safety_notes}}
- Follow-up: {{follow_up_plan}}

⚠️ This service is for informational purposes only and does not replace professional medical advice. For emergencies or uncertain symptoms, seek immediate care from a licensed healthcare provider.

---

## PDF Export (For Doctor Visit)
- Member details
- Current medications/allergies/conditions
- Symptom history and timeline
- Home measurements (BP, glucose, O₂ sat, temperature)
- Self-care tried and response
- Assistant’s suggested differentials (with likelihood) — not a diagnosis
- Suggested labs or referrals for clinician discussion

---

## Family Health Dashboard (Longitudinal)
- Trends: weight, BMI, BP, glucose, sleep, activity
- Condition trackers: hypertension, diabetes, asthma, etc.
- Preventive care: screenings and vaccinations status by guideline
- Alerts feed and resolved items

---

## Alerts (Push/SMS/Email)
- Urgent follow-up: {{reason}}
- Missed monitoring entry: {{metric}}
- Preventive care due: {{item}} by {{date}}
- Medication reminder: {{med_name}} {{dose}} at {{time}}
