# EcoSphere Backend API

Enterprise ESG & Sustainability Management Platform Backend.

## Tech Stack
- **Runtime:** Node.js v18+
- **Framework:** Express.js
- **Database:** PostgreSQL 15
- **ORM:** Prisma (`prisma/schema.prisma`)
- **Authentication:** JWT & bcryptjs
- **AI Integration:** Groq SDK (`llama-3.3-70b-versatile`)
- **OCR & Reports:** Tesseract.js, pdf-parse, PDFKit, json2csv
- **Real-Time & Docs:** Socket.io, Swagger UI (`/api-docs`)

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `JWT_SECRET`, and `GROQ_API_KEY`:
```bash
cp .env.example .env
```

### 3. Database Setup & Seed
```bash
npx prisma generate
npx prisma db push
npm run seed
```

### 4. Run Development Server
```bash
npm run dev
```
Server runs on `http://localhost:5000` (API docs at `http://localhost:5000/api-docs`).

## Docker Deployment
Configure `.env` (with `POSTGRES_PASSWORD` and `JWT_SECRET`) and launch PostgreSQL + API:
```bash
docker-compose up -d --build
```

## API Structure
- `/api/auth` — User Authentication
- `/api/settings` — Departments & Categories
- `/api/environmental` — Emission Factors, Carbon Transactions, Goals
- `/api/social` — Gamification, CSR, Challenges
- `/api/governance` — Policies, Audits, Compliance
- `/api/documents` — Document Upload & OCR Text Extraction
- `/api/notifications` — System Alerts
- `/api/reports` — PDF & CSV Exports
- `/api/ai` — Groq Llama-3.3 ESG Advisor
- `/api/dashboard` — KPI & Summary Analytics
