# AI Family Doctor API (Prototype)

Endpoints
- POST /auth/login { username, password } -> { token, roles }
- GET /api/household (auth: household_admin)
- GET /api/members (auth: household_admin)
- POST /api/members { name, dob, sex }
- GET /api/consultations
- POST /api/consultations { memberId, symptoms, onset?, duration?, severity?, vitals? }

Data is encrypted at rest in ./data via AES-256-GCM using a master key from env.
