# PulseRoute — Regional Emergency Medical Dispatch & ICU Telemetry System

![Python](./.github/badges/python.svg)
![Django](./.github/badges/django.svg)
![React](./.github/badges/react.svg)
![Redis](./.github/badges/redis.svg)
![Docker](./.github/badges/docker.svg)
![Coverage](./.github/badges/coverage.svg)


![Python](https://shields.io)
![Django](https://shields.io)
![React](https://shields.io)
![Redis](https://shields.io)
![Docker](https://shields.io)
![Coverage](https://shields.io)


![Python](https://shields.io)
![Django](https://shields.io)
![React](https://shields.io)
![Redis](https://shields.io)
![Docker](https://shields.io)
![Region](https://shields.io)


![Python](https://shields.io)
![Django](https://shields.io)
![React](https://shields.io)
![Redis](https://shields.io)
![Docker](https://shields.io)
![Region](https://shields.io)


**PulseRoute** is a real-time Emergency Medical Services (EMS) dispatch, ambulance telemetry, and hospital ICU bed-locking platform built for **Homa Bay and the wider Western & Lake Region of Kenya** (9 connected counties, 12 referral hospitals, and 8 ALS/BLS ambulance units).

---

## Key Features

* **Central Regional Dispatch (`/dispatcher`):** Interactive Leaflet map with direct map-click scene pinning, county quick-jump filters across 9 counties, Multi-Patient Surge (MCI) dispatch (1–4 casualties), and automatic ICU surge diversion alerts.
* **Field Paramedic Terminal (`/paramedic`):** Live **NEWS2** (National Early Warning Score 2) clinical risk calculation, atomic ICU/General Ward bed reservation, OSRM road route telemetry, and a real-time road transit simulator.
* **Hospital ER Triage & Inventory (`/hospital-er`):** Live incoming pre-arrival ambulance cards with **Golden Hour trauma countdown timers**, vitals telemetry (`BP`, `Pulse`, `SpO₂`), specialist roster status, and one-click bed release controls.
* **Clinical Audit & Handover Log (`/activity-log`):** Timestamped regional dispatch ledger, fleet readiness roster, low-ICU divert watch, and one-click **CSV shift report export**.
* **Real-Time WebSockets & Audio Alerts:** Powered by **Django Channels**, **Daphne (ASGI)**, and **Redis**, with Web Audio API hospital monitor emergency chimes and responsive mobile drawer navigation.

---

## System Architecture

```text
[React + Vite + Leaflet UI]  ──(HTTP / WS)──▶  [Nginx Reverse Proxy :3000]
                                                        │
                                       ┌────────────────┴────────────────┐
                                       ▼                                 ▼
                         [Django REST + Daphne :8000]       [Redis Channel Layer :6379]
                                       │
                                       ▼
                              [SQLite / PostgreSQL]
```

* **Frontend:** React 19, Vite, Bootstrap 5, Leaflet (`react-leaflet`), Lucide Icons, Web Audio API
* **Backend:** Python 3.12, Django 6.1, Django REST Framework, SimpleJWT, Django Channels, Daphne
* **Infrastructure:** Docker, Docker Compose, Nginx, Redis 7

---

## Quick Start with Docker (Recommended)

Ensure **Docker** and **Docker Compose** are installed, then run from the project root:

```bash
docker compose up --build
```

Once the containers are running:
* **Web Application (Nginx):** `http://localhost:3000`
* **Backend API & WebSockets (Daphne):** `http://localhost:8000`
* **Redis Broker:** `localhost:6379`

To stop the containers:

```bash
docker compose down
```

---

## Manual Local Development Setup

### 1. Backend (Django + Daphne + Redis)
```bash
cd Backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```

### 2. Frontend (React + Vite)
```bash
cd Frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Demo Role Credentials

| Role | Username | Password | Workspace Route |
| :--- | :--- | :--- | :--- |
| **Central Dispatcher** | `dispatch_admin` | `Pulse@2026` | `/dispatcher` |
| **Field Paramedic** | `paramedic_01` | `Pulse@2026` | `/paramedic` |
| **Hospital ER Admin** | `er_homabay` | `Pulse@2026` | `/hospital-er` |

---

## Project Structure

```text
PulseRoute/
├── Backend/
│   ├── accounts/          # Custom User model & JWT role authentication
│   ├── hospitals/         # 12 regional facilities, ICU/ward beds & atomic release API
│   ├── dispatch/          # Incidents, ambulances, NEWS2 triage & Channels WebSockets
│   ├── core/              # Django settings, ASGI/WSGI & URL routing
│   ├── Dockerfile
│   └── requirements.txt
├── Frontend/
│   ├── src/
│   │   ├── components/    # LiveMap (Leaflet + OSRM) & responsive Sidebar
│   │   ├── pages/         # Login, Dispatcher, Paramedic, HospitalER, ActivityLog, Settings
│   │   ├── services/      # Axios API client, WebSocket client, NEWS2/Golden Hour & Audio
│   │   └── styles/        # Custom clinical forest-teal theme
│   ├── Dockerfile
│   └── nginx.conf
└── docker-compose.yml
```
