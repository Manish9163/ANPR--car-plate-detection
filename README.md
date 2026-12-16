<div align="center">

# 🚗 PlateVision ANPR

**Production-grade Automated Number Plate Recognition Platform**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-00DBDE?style=flat-square&logo=pytorch&logoColor=white)](https://ultralytics.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

*A full-stack computer vision platform featuring a 19-stage OpenCV pipeline, YOLOv8 neural plate detection, EasyOCR transcription, and real-time React dashboard — built for Indian number plate recognition (MoRTH 1989 compliant).*

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
  - [Docker Setup](#docker-setup)
- [The 19-Stage CV Pipeline](#-the-19-stage-cv-pipeline)
- [API Reference](#-api-reference)
- [Application Pages](#-application-pages)
- [Configuration](#-configuration)
- [Running Tests](#-running-tests)
- [Contributing](#-contributing)

---

## 🔭 Overview

**PlateVision** is a portfolio-grade Automated Number Plate Recognition (ANPR) system designed for Indian road infrastructure. It processes vehicle images, webcam streams, and surveillance video through a rigorous 19-stage computer vision pipeline — from raw pixel input to MoRTH-validated plate text — and exposes everything through a modern, real-time web dashboard.

> **Target use case:** Smart city checkpoints, toll gates, parking enforcement, and traffic surveillance for Indian vehicles with standard HSRP plates.

---

## ✨ Features

### 🧠 Computer Vision
- **YOLOv8** neural plate localization with OpenCV contour fallback
- **19-stage pipeline** with intermediate step visualization (images + timings)
- **4-point homography** perspective rectification for skewed plates
- **CLAHE** contrast equalization, bilateral denoising, Otsu + adaptive binarization
- **EasyOCR** (CRAFT/CRNN) deep text transcription
- **OCR post-processor** with bidirectional confusion matrix correction (`O↔0`, `I↔1`, `B↔8`, `S↔5`)
- **MoRTH 1989 regex** validation: `^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$`
- **Parallel inference** with pre-warmed dual model manager (zero cold-start delay)
- Vehicle brand and color classification modules

### 🔐 Security & Auth
- **Argon2id** password hashing (OWASP recommended: `time_cost=3`, `mem=64MB`, `parallelism=4`)
- **JWT** access + refresh token pair with configurable expiry
- **RBAC** with three roles: `ADMIN`, `OPERATOR`, `VIEWER`
- Audit log model for all recognition events

### 🖥️ Frontend
- **React 19** + **TypeScript 6** + **Vite 8**
- **Tailwind CSS v4** — zinc-950 dark palette, single teal accent
- **Framer Motion** + **GSAP** animations; **Lenis** smooth scroll
- **React Three Fiber** — 3D hero scene, particle field, holo grid
- Real-time dashboard with live KPI polling
- 19-stage pipeline visualizer with per-stage parameter tables and math specs
- Webcam live feed via `getUserMedia` with auto-scan and FPS counter
- Interactive traffic video timeline with event markers
- HSRP plate badge renderer (official blue IND ribbon)
- Client-side CSV export of full audit history

### 🏗️ Infrastructure
- **FastAPI** async REST API with OpenAPI/Swagger at `/api/docs`
- **SQLAlchemy 2** ORM with SQLite (dev) / PostgreSQL (prod) support
- **Docker + Docker Compose** for one-command deployment
- Static file serving for pipeline stage images

---

## 🏛️ System Architecture

```
┌─────────────────────────────────────────────────────┐
│                   React Frontend                     │
│   Vite 8 · React 19 · TypeScript · Tailwind v4      │
│   React Three Fiber · Framer Motion · GSAP · Lenis  │
└────────────────────┬────────────────────────────────┘
                     │  Axios  /api  Bearer JWT
┌────────────────────▼────────────────────────────────┐
│                 FastAPI Backend                       │
│   Auth (Argon2id + JWT)  ·  RBAC  ·  Audit Logs     │
│   CORS  ·  Static Files  ·  Exception Handlers       │
└───────────┬───────────────────────┬─────────────────┘
            │                       │
┌───────────▼──────────┐  ┌────────▼────────────────┐
│   CV / ML Pipeline   │  │   SQLAlchemy ORM         │
│                      │  │                          │
│  Preprocessor        │  │  Users · Recognitions    │
│  YOLOv8 Detector     │  │  RefreshTokens           │
│  Perspective Correct │  │  AuditLogs               │
│  Plate Enhancer      │  │                          │
│  EasyOCR Engine      │  │  SQLite (dev)            │
│  OCR Postprocessor   │  │  PostgreSQL (prod)       │
│  Brand Detector      │  └─────────────────────────┘
│  Color Classifier    │
│  Parallel Inference  │
└──────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend Framework** | FastAPI 0.110+, Uvicorn |
| **ML / Vision** | YOLOv8 (Ultralytics 8.1+), OpenCV 4.9+, EasyOCR, scikit-image |
| **Data / ORM** | SQLAlchemy 2, Alembic, SQLite / PostgreSQL |
| **Auth** | Argon2-cffi, PyJWT (RS256/HS256) |
| **Frontend** | React 19, TypeScript 6, Vite 8 |
| **Styling** | Tailwind CSS v4, CVA, clsx |
| **Animation** | Framer Motion 13, GSAP 3, Lenis |
| **3D** | Three.js, React Three Fiber, React Three Drei |
| **Icons** | Lucide React |
| **Containerization** | Docker, Docker Compose |
| **Linting** | oxlint |

---

## 📁 Project Structure

```
imgProcessingProj/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/          # health, auth, users, anpr, recognitions, analytics
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic settings (env-driven)
│   │   │   ├── database.py      # SQLAlchemy engine & session
│   │   │   ├── security.py      # Argon2id hashing, JWT tokens, RBAC roles
│   │   │   └── exceptions.py    # Global FastAPI exception handlers
│   │   ├── cv/
│   │   │   ├── pipeline.py      # Main CV orchestrator (19 stages)
│   │   │   ├── preprocessor.py  # Resize, denoise, CLAHE, color spaces
│   │   │   ├── detector.py      # YOLOv8 plate localization
│   │   │   ├── perspective.py   # 4-point homography rectification
│   │   │   ├── enhancer.py      # Plate-level CLAHE + binarization
│   │   │   ├── brand_detector.py
│   │   │   └── color_classifier.py
│   │   ├── ocr/
│   │   │   ├── engine.py        # EasyOCR integration
│   │   │   ├── postprocessor.py # Confusion matrix correction + formatting
│   │   │   └── validator.py     # MoRTH 1989 regex validation
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic request/response schemas
│   │   ├── services/
│   │   │   ├── anpr_service.py
│   │   │   ├── auth_service.py
│   │   │   ├── analytics_service.py
│   │   │   ├── recognition_service.py
│   │   │   ├── user_service.py
│   │   │   └── parallel_inference.py  # Dual model warm-up manager
│   │   ├── storage/             # File system management
│   │   └── db/seed.py           # DB init & default account seeding
│   ├── tests/                   # pytest test suite
│   ├── requirements.txt
│   └── main.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── three/           # 3D scene components (R3F)
│   │   │   ├── ui/              # Reusable design system components
│   │   │   └── NineteenStageValidation.tsx
│   │   ├── pages/               # Route-level page components
│   │   ├── layouts/             # AppLayout (sidebar) + PublicLayout
│   │   ├── styles/globals.css
│   │   └── types/index.ts
│   ├── public/samples/          # Benchmark sample images (DL, MH, KA…)
│   ├── vite.config.ts
│   └── package.json
│
├── ml/
│   └── vehicle_classifier/      # YOLOv8n-cls training scripts
│       ├── train.py
│       ├── predict.py
│       └── prepare_dataset.py
│
├── infrastructure/
│   └── docker/                  # Dockerfile.backend / Dockerfile.frontend
├── docker-compose.yml
├── .env.example
└── walkthrough.md
```

---

## 🚀 Getting Started

### Prerequisites

| Requirement | Version |
|---|---|
| Python | ≥ 3.10 |
| Node.js | ≥ 18 |
| npm | ≥ 9 |
| Git | any |
| Docker *(optional)* | ≥ 24 |

---

### Backend Setup

**1. Clone the repository**
```bash
git clone https://github.com/Manish9163/ANPR--car-plate-detection.git
cd ANPR--car-plate-detection
```

**2. Create and activate a virtual environment**
```bash
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate
```

**3. Install Python dependencies**
```bash
pip install -r backend/requirements.txt
```

**4. Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` and set the required values:

```env
SECRET_KEY="your-secure-random-jwt-secret"
DATABASE_URL="sqlite:///./platevision.db"
ADMIN_EMAIL="admin@yourdomain.com"
ADMIN_PASSWORD="StrongAdminPassword123!"
YOLO_MODEL_PATH="./ml/models/plate_detector.pt"
```

> **Note:** Place your trained YOLOv8 plate detector weights at the path specified in `YOLO_MODEL_PATH`. If the model is unavailable, the pipeline falls back to OpenCV contour detection.

**5. Start the backend server**
```bash
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

The API will be available at:
- **REST API:** `http://127.0.0.1:8000/api`
- **Swagger UI:** `http://127.0.0.1:8000/api/docs`
- **ReDoc:** `http://127.0.0.1:8000/api/redoc`

---

### Frontend Setup

**1. Navigate to the frontend directory**
```bash
cd frontend
```

**2. Install dependencies**
```bash
npm install
```

**3. Start the development server**
```bash
npm run dev
```

The frontend will be available at **`http://localhost:5173`** with `/api` requests proxied to the FastAPI backend.

**4. Build for production**
```bash
npm run build
```

---

### Docker Setup

Run the entire stack (backend + frontend) with a single command:

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | `http://localhost:3000` |
| Backend API | `http://localhost:8000/api` |
| Swagger UI | `http://localhost:8000/api/docs` |

---

## 🔬 The 19-Stage CV Pipeline

Each recognition request is processed through a deterministic 19-stage pipeline. Every intermediate image is saved and returned to the frontend for step-by-step visualization.

```
Phase 1 — Preprocessing (Stages 1–8)
├── S01  Image Decoding & Magic Byte Integrity Check
├── S02  Aspect-Preserving Normalization (max 1280px)
├── S03  Laplacian Variance — Blur & Noise Analysis
├── S04  Bilateral Edge-Preserving Denoising
├── S05  ITU-R BT.601 Grayscale Luminance Conversion
├── S06  HSV Color Space Decomposition
├── S07  CIE L*a*b* Perceptual Mapping
└── S08  Global CLAHE Contrast Equalization

Phase 2 — Plate Localization (Stages 9–11)
├── S09  YOLOv8 CSPDarknet Neural Localization
├── S10  10% Padded Margin ROI Extraction
└── S11  4-Point Homography Perspective Rectification

Phase 3 — Plate Enhancement (Stages 12–17)
├── S12  High-Density Plate Grayscale
├── S13  Aggressive CLAHE (clipLimit=3.0)
├── S14  Gaussian Adaptive Binarization (Otsu)
├── S15  Morphological Opening (noise removal)
├── S16  Morphological Closing (gap filling)
└── S17  Dual-Threshold Canny Contour Detection

Phase 4 — OCR & Validation (Stages 18–19)
├── S18  Deep CRAFT/CRNN EasyOCR Sequence Transcription
└── S19  MoRTH 1989 Regex Validation + Confusion Matrix Correction
         ( O↔0, I↔1, B↔8, S↔5, L↔1, Z↔2 )
```

**MoRTH plate format regex:**
```
^[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}$
```
Example valid plates: `DL 01 AB 1234`, `MH 12 CD 5678`, `KA 03 EF 9012`

---

## 📡 API Reference

All endpoints are prefixed with `/api`. Full interactive documentation at `/api/docs`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | ❌ | Health check |
| `POST` | `/api/auth/login` | ❌ | Login → access + refresh tokens |
| `POST` | `/api/auth/refresh` | ❌ | Refresh access token |
| `POST` | `/api/auth/logout` | ✅ | Invalidate refresh token |
| `GET` | `/api/users/me` | ✅ | Current user profile |
| `GET` | `/api/users` | ✅ Admin | List all users |
| `POST` | `/api/users` | ✅ Admin | Create user |
| `PUT` | `/api/users/{id}/role` | ✅ Admin | Update user role |
| `POST` | `/api/anpr/recognize` | ✅ | Run full ANPR pipeline on image |
| `POST` | `/api/anpr/recognize-base64` | ✅ | ANPR from base64 (webcam frames) |
| `GET` | `/api/recognitions` | ✅ | Paginated recognition history |
| `GET` | `/api/recognitions/{id}` | ✅ | Single recognition detail + stages |
| `GET` | `/api/analytics/overview` | ✅ | KPI aggregates |
| `GET` | `/api/analytics/pipeline-latency` | ✅ | Per-stage timing breakdown |
| `GET` | `/api/analytics/state-distribution` | ✅ | Indian state detection counts |

---

## 🗺️ Application Pages

| Route | Page | Description |
|---|---|---|
| `/` | Landing | Editorial hero, CV HUD viewfinder, pipeline story, tech stack |
| `/login` | Login | Split layout, 1-click demo credentials |
| `/register` | Register | Operator account creation |
| `/dashboard` | Dashboard | 4 live KPIs, system health, recent detections table |
| `/recognize` | Recognize | Drag & drop upload, benchmark samples, 19-stage stepper |
| `/live` | Live Feed | `getUserMedia` webcam, auto-scan interval, live FPS |
| `/video` | Video | Traffic video upload, timeline event markers, seek |
| `/history` | History | Searchable table, source filter, CSV export |
| `/pipeline-visualizer` | Pipeline | 19-stage image grid, math specs, parameter tables |
| `/analytics` | Analytics | Stage latency chart, state distribution, time filters |
| `/settings` | Settings | Confidence threshold slider, camera config, profile |
| `/admin/users` | Admin | RBAC user management, role provisioning |

**Default demo credentials** (seeded on first startup):

| Role | Email | Password |
|---|---|---|
| Admin | Set in `.env` → `ADMIN_EMAIL` | Set in `.env` → `ADMIN_PASSWORD` |

---

## ⚙️ Configuration

All configuration is managed via environment variables. Copy `.env.example` to `.env` and edit:

| Variable | Default | Description |
|---|---|---|
| `PROJECT_NAME` | `PlateVision ANPR` | App name |
| `ENVIRONMENT` | `development` | `development` / `production` |
| `HOST` | `127.0.0.1` | Uvicorn bind host |
| `PORT` | `8000` | Uvicorn bind port |
| `SECRET_KEY` | *(change this!)* | JWT signing key |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Access token TTL |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh token TTL |
| `DATABASE_URL` | `sqlite:///./platevision.db` | SQLAlchemy database URL |
| `UPLOAD_DIR` | `./uploads` | Directory for processed images |
| `MAX_UPLOAD_SIZE_MB` | `25` | Max image upload size |
| `YOLO_MODEL_PATH` | `./ml/models/plate_detector.pt` | YOLOv8 weights path |
| `CONFIDENCE_THRESHOLD` | `0.35` | YOLO detection confidence |
| `IOU_THRESHOLD` | `0.45` | YOLO IoU threshold |
| `ADMIN_EMAIL` | *(set this!)* | Seeded admin account email |
| `ADMIN_USERNAME` | `admin` | Seeded admin username |
| `ADMIN_PASSWORD` | *(set this!)* | Seeded admin password |
| `CORS_ORIGINS` | `["http://localhost:5173"]` | Allowed CORS origins (JSON array) |

---

## 🧪 Running Tests

The backend ships with a **pytest** test suite covering the CV pipeline, OCR post-processor, validator, security layer, and API routes.

```bash
# From the project root (with .venv activated)
python -m pytest backend/tests/ -v
```

**Test modules:**

| File | Coverage Area |
|---|---|
| `test_api.py` | FastAPI route integration tests |
| `test_cv.py` | Computer vision pipeline unit tests |
| `test_postprocessor.py` | OCR confusion matrix correction |
| `test_validator.py` | MoRTH regex validation edge cases |
| `test_security.py` | Argon2id hashing & JWT token lifecycle |
| `test_parallel_inference.py` | Dual model manager warm-up |
| `test_morth.py` | Extended MoRTH plate format tests |
| `test_random_dataset.py` | Dataset sampling and augmentation |

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to the branch: `git push origin feat/your-feature`
5. Open a Pull Request

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 📄 License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for details.

---

<div align="center">

Built with ❤️ by **Manish Das**

[GitHub](https://github.com/Manish9163) · [Repository](https://github.com/Manish9163/ANPR--car-plate-detection)

</div>

