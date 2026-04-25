# GFD – Gestión y Fiscalización Digital

> **Production SaaS platform for regulatory mining compliance in Colombia.**
> Built with Next.js 14, FastAPI, PostgreSQL/PostGIS, and Docker.

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PostGIS-336791?style=flat-square&logo=postgresql)](https://postgis.net/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker)](https://www.docker.com/)
[![Railway](https://img.shields.io/badge/Deployed-Railway-0B0D0E?style=flat-square&logo=railway)](https://railway.app/)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=flat-square)](#license)

---

## Overview

GFD is a multi-tenant SaaS platform designed for the Colombian regulated mining sector. It enables mining title holders (*titulares*) and their field operators (*operarios*) to manage production records, track environmental compliance, and submit regulatory reports — all within a geospatially-aware interface aligned with Colombian normative frameworks (ANLA, CARs, DIVIPOLA).

The platform entered its first production pilot in May 2025 with a gold mining operation in Marmato, Caldas.

<!-- SCREENSHOT: Replace this comment with your dashboard screenshot -->
<!-- ![GFD Dashboard](docs/screenshots/dashboard.png) -->

---

## Key Features

- **Role-based access control** — three independent user roles: Admin, Titular, and Operario, each with dedicated workflows and UI
- **Geospatial mining title management** — 29-field concession form with dynamic DIVIPOLA (Colombian administrative divisions) and CAR (regional environmental authorities) dropdowns; concession boundaries stored and queried via PostGIS
- **Interactive geovisor** — map-based visualization of mining concessions and their compliance status across Colombian territory
- **Production tracking** — dual production record types (raw tonnage and mineral grams) with full audit trail per operario
- **Analytics dashboards** — production trends, compliance summaries, and operational KPIs rendered with Recharts for both Admin and Titular roles
- **Regulatory workflow management** — structured flows for environmental reporting aligned with ANLA and CAR requirements

<!-- SCREENSHOT: Replace this comment with the geovisor/map screenshot -->
<!-- ![Geovisor](docs/screenshots/geovisor.png) -->

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                    │
│              Next.js 14 · TypeScript                 │
│         App Router · Server Components · Recharts    │
└──────────────────────┬──────────────────────────────┘
                       │ HTTPS / REST
┌──────────────────────▼──────────────────────────────┐
│                   BACKEND API                        │
│           FastAPI · Python · Uvicorn                 │
│      JWT Auth · SQLAlchemy ORM · Alembic             │
│              Deployed on Railway (Docker)            │
└──────────────────────┬──────────────────────────────┘
                       │ SQLAlchemy
┌──────────────────────▼──────────────────────────────┐
│                   DATABASE                           │
│          PostgreSQL · PostGIS extension              │
│    Mining concessions · Production records           │
│       Users · Compliance data · Geospatial data      │
└─────────────────────────────────────────────────────┘
```

**Frontend** is deployed on cPanel/BanaHosting with a Node.js runtime.
**Backend** runs in a Docker container on Railway.
**Database** is a managed PostgreSQL instance on Railway with PostGIS enabled.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | Next.js 14 (App Router) |
| UI language | TypeScript |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Forms | React Hook Form |
| Backend framework | FastAPI |
| Backend language | Python 3.11 |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Database | PostgreSQL + PostGIS |
| Authentication | JWT (python-jose) |
| Containerization | Docker · Docker Compose |
| Backend hosting | Railway |
| Frontend hosting | cPanel · BanaHosting |
| Version control | GitHub |

---

## Data Model (simplified)

```
Usuario (users)
├── rol: admin | titular | operario
├── assigned to → Titulo (mining title)
│
Titulo (mining titles)
├── 29 regulatory fields
├── DIVIPOLA references (department, municipality)
├── CAR references (regional environmental authority)
├── coordenadas: TEXT (WKT geospatial representation)
│
Produccion (production records)
├── tipo: raw (toneladas) | mineral (gramos)
├── linked to Titulo + Operario
└── timestamped audit trail
```

---

## Project Structure

```
gfd-v2/
├── frontend/                  # Next.js 14 application
│   ├── app/                   # App Router pages and layouts
│   ├── components/            # Reusable UI components
│   │   ├── dashboard/         # Analytics and chart components
│   │   ├── forms/             # Title management and production forms
│   │   └── map/               # Geovisor / Leaflet components
│   ├── lib/                   # API client, auth helpers, utilities
│   └── types/                 # TypeScript type definitions
│
├── app/                       # FastAPI backend
│   ├── routers/               # API route handlers by domain
│   ├── models/                # SQLAlchemy ORM models
│   ├── schemas/               # Pydantic request/response schemas
│   ├── crud/                  # Database operations layer
│   └── core/                  # Auth, config, database connection
│
├── alembic/                   # Database migration history
├── docker-compose.yml         # Local development orchestration
└── Dockerfile                 # Production container definition
```

---

## Local Development

### Prerequisites

- Docker and Docker Compose
- Node.js 18+
- Python 3.11+

### Backend

```bash
# Clone the repository
git clone https://github.com/sebasescobarv/gfd-v2.git
cd gfd-v2

# Start database and API with Docker Compose
docker compose up -d

# The API will be available at http://localhost:8000
# Interactive docs at http://localhost:8000/docs
```

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL=http://localhost:8000

# Start development server
npm run dev

# App available at http://localhost:3000
```

---

## API Overview

The backend exposes a RESTful API documented via Swagger UI at `/docs`.

| Resource | Endpoints | Description |
|---|---|---|
| `/auth` | POST /login, POST /register | JWT authentication |
| `/usuarios` | GET, POST, PATCH, DELETE | User management |
| `/titulos` | GET, POST, PATCH, DELETE | Mining title CRUD |
| `/produccion` | GET, POST, PATCH, DELETE | Production records |
| `/dashboard` | GET /admin, GET /titular | Analytics data |
| `/geovisor` | GET /concesiones | Geospatial data for map |

---

## Deployment

### Backend (Railway)

The backend is containerized and deployed on Railway. Each push to `main` triggers an automatic redeploy.

```bash
# Environment variables required on Railway:
DATABASE_URL=postgresql://user:password@host:5432/gfd
SECRET_KEY=your-jwt-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
CORS_ORIGINS=https://tintaverde.co
```

### Frontend (cPanel)

```bash
# Build and package
npm run build
zip -r ../next-build.zip .next

# Upload next-build.zip via cPanel File Manager
# Restart Node.js app from cPanel Node.js section
```

---

## Regulatory Context

GFD is designed specifically for Colombia's formal mining sector regulatory framework:

- **ANLA** — Autoridad Nacional de Licencias Ambientales (environmental licensing)
- **CARs** — Corporaciones Autónomas Regionales (16 regional environmental authorities)
- **DIVIPOLA** — DANE's national administrative division codes (departments and municipalities)
- **Títulos mineros** — concession titles issued by the Agencia Nacional de Minería (ANM)

---

## Roadmap

- [ ] PDF export for regulatory reports (ANLA/CAR submission format)
- [ ] Automated compliance deadline reminders
- [ ] Mobile-responsive operario interface
- [ ] Multi-language support (Spanish / English)
- [ ] ESG traceability layer for environmental reporting
- [ ] Financial integration for royalty calculation

---

## Author

**Sebastián Escobar Vargas**
Full-Stack Developer · Co-founder (15% equity)

- GitHub: [@sebasescobarv](https://github.com/sebasescobarv)
- Email: sebastian.escobar.vargas@gmail.com
- LinkedIn: [linkedin.com/in/sebastián-escobar-vargas-](https://linkedin.com/in/sebastián-escobar-vargas-)

---

## License

This software is proprietary and confidential.
Copyright © 2024–2026 GFD – Gestión y Fiscalización Digital. All rights reserved.

Unauthorized copying, distribution, modification, or use of this software,
via any medium, is strictly prohibited without prior written permission
from the copyright holders.