# PulseRoute 🚑🏥
### Real-Time Emergency Dispatch, Smart ICU Triage & Regional Hospital Bed Network

**PulseRoute** is a full-stack emergency response and hospital resource coordination platform engineered to eliminate **blind ambulance transfers** across **9 counties in Western & Lake Region Kenya** (Homa Bay, Migori, Kisumu, Siaya, Vihiga, Kakamega, Busia, Bungoma, and Trans Nzoia).

Instead of paramedics transporting critical patients to overcrowded clinics with zero open ICU beds, PulseRoute connects **Central Dispatchers**, **Ambulance Paramedics**, and **Hospital ER Triage Teams** over live WebSockets—automating hospital selection via real-time driving ETAs and atomically locking the receiving bed before the ambulance departs the scene.

---

## 🌟 Core Innovations

* **Zero Blind Transfers (Atomic Bed Locking):** Uses Django's `transaction.atomic()` to match critical patients with facilities that have verified open ICU/General beds and automatically reserves (`decrements`) the bed upon triage submission—preventing double-booking during simultaneous emergencies.
* **Live OSRM Driving ETA Routing:** Queries real road-network driving durations and turn-by-turn route geometries via the Open Source Routing Machine (OSRM), with an automatic Haversine distance fallback for offline resilience.
* **Bi-Directional WebSocket Telemetry (`Django Channels` + `Daphne`):** Streams live ambulance GPS coordinates, dispatch assignments, incoming ER triage alerts, and bed-release updates across all three operational dashboards in real time with zero page refreshes.
* **9-County Regional Coverage:** Pre-seeded with 12 major county and sub-county referral facilities—including **Homa Bay County Referral**, **JOOTRH (Kisumu)**, **Kakamega County General**, **Migori**, **Siaya**, **Vihiga**, **Busia**, **Bungoma**, and **Kitale County Referral**—plus 8 regional ambulance units.

---

## 🏗️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend & Real-Time Engine** | Python 3, Django, Django REST Framework, Django Channels, Daphne (ASGI), SimpleJWT |
| **Routing & Geospatial Logic** | OSRM Driving API, Haversine Spherical Distance Algorithm, Leaflet & React-Leaflet |
| **Frontend Command UI** | React (Vite), Bootstrap 5 (Clinical Healthcare Theme), Axios, Lucide React Icons |
| **Database** | SQLite3 (with atomic row locking and JSONField telemetry storage) |

---

## 🖥️ Three Synchronized Role Dashboards

1. **Central Dispatch Command (`/dispatcher`):**
   * Interactive regional Leaflet map displaying live ambulance markers, color-coded hospital capacity pins, and pulsing active incident beacons.
   * Click-on-map emergency logging that automatically dispatches the nearest `IDLE` ambulance unit.
2. **Ambulance Paramedic Mobile View (`/paramedic`):**
   * Field triage vitals submission (Severity, Blood Pressure, Heart Rate, SpO₂) that triggers the Smart Hospital Matching Engine.
   * Live GPS route simulation that streams real-time coordinates along the road to the receiving ER and dispatcher map.
3. **Hospital ER Triage Station (`/hospital-er`):**
   * Real-time incoming ambulance arrival countdown and pre-arrival patient vitals feed.
   * One-click ICU and General bed release controls upon patient discharge or stabilization.

---

## 🚀 Local Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/mrofflinedev/PulseRoute
cd PulseRoute
```

### 2. Backend Setup (`Backend/`)
```bash
cd Backend
python3 -m venv venv
source venv/bin/activate
pip install django djangorestframework djangorestframework-simplejwt django-cors-headers channels daphne requests

python3 manage.py migrate
python3 seed.py
python3 manage.py runserver
```
*The ASGI/Daphne server will start at `http://127.0.0.1:8000` (REST API at `/api/...` and WebSocket stream at `ws://127.0.0.1:8000/ws/tracking/`).*

### 3. Frontend Setup (`frontend/`)
Open a second terminal window:
```bash
cd frontend
npm install
npm run dev
```
*The clinical React dashboard will launch at `http://localhost:5173`.*

---

## 🔑 Demo Role Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Central Dispatcher** | `dispatch_admin` | `Pulse@2026` |
| **Ambulance Paramedic** | `paramedic_01` | `Pulse@2026` |
| **Hospital ER Staff** | `er_homabay` | `Pulse@2026` |

---

## 📁 Project Architecture

```text
PulseRoute/
├── Backend/
│   ├── core/            # ASGI routing, settings, and master URL configuration
│   ├── accounts/        # Custom role-based User model & JWT authentication
│   ├── hospitals/       # Hospital bed inventory, specialist flags & release endpoints
│   ├── dispatch/        # Ambulance fleet, EmergencyIncident, OSRM/Haversine triage & WebSockets
│   └── seed.py          # 9-county regional hospital & ambulance fleet seeder
└── frontend/
    ├── public/images/   # Regional hospital & ambulance visual assets
    └── src/
        ├── services/    # Axios JWT client (api.js) & WebSocket stream manager (socket.js)
        ├── components/  # Clinical Navbar & interactive 9-county LiveMap
        └── pages/       # Login, Dispatcher, Paramedic & HospitalER dashboards
```
