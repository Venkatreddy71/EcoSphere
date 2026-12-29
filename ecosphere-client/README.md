# EcoSphere Frontend (`ecosphere-client`)

React + Vite ESG & Sustainability Portal connecting to `ecosphere-backend`.

## Environment Configuration

Copy `.env.example` to `.env` for local customization:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `http://localhost:5000` | Base URL for backend REST API requests |
| `VITE_SOCKET_URL` | `VITE_API_URL` | Socket.IO server URL for live ESG score and compliance events |
| `VITE_ENABLE_DEMO_HINT` | `false` | Optional flag (`true`) to display seeded demo account emails on the login form outside dev mode |

## Live API vs. Sample Data Scope

- **Live Backend API (`/api/*` + Socket.IO):** Authentication (`/api/auth/*`), Dashboard ESG Scores & KPIs (`/api/dashboard/summary`, `/api/dashboard/kpis`), AI ESG Advisor (`/api/ai/*`), Document OCR persistence (`/api/documents/upload`), and real-time score updates.
- **In-Browser Sample Workspace (`src/data/mockData.js`):** Interactive tables and forms for Environmental, Social/CSR, Governance, and Gamification views initialize from `src/data/mockData.js` in client memory. Document OCR upload persists the extracted document on the backend and appends a labeled client-side sample ledger entry (`[Sample Preview] OCR - ...`) for immediate UI feedback.
