# StaySphere — Full-Stack Hotel & Event Booking System

> **BEE-II Full-Stack Evaluation Project (MERN Stack)**

**Tagline:** Find your stay. Book with confidence.

StaySphere is a scalable full-stack MERN application for discovering, reviewing, and booking hotels, villas, resorts, homestays, hostels, apartments, and event venues across India with a real-time date-conflict availability engine.

---

## Architecture & Applied Concepts

### 1. Node.js Core & Express.js Backend (`staysphere/server`)
- **Core Modules**: `fs`, `path`, `crypto`, `stream` (`Readable.from`, `fs.createWriteStream`), `Buffer`, `events` (`EventEmitter`).
- **Event-Driven Audit Logging**: `events/appEvents.js` uses `EventEmitter` to emit domain events (`auth:login`, `booking:created`, `booking:cancelled`, `property:created`, `review:created`) written via writable streams in `utils/logger.js` to `logs/app.log`, `logs/error.log`, and `logs/audit.log`.
- **Streamed File Downloads**:
  - `GET /api/bookings/:id/receipt` streams booking receipts via `Readable.from(Buffer)`
  - `GET /api/bookings/export/csv` streams full booking CSV exports for admins
- **Security, Validation & Error Handling**:
  - `express-validator` schemas in `middleware/validators.js`
  - Custom input sanitization (`$`, `.`, null-byte stripping) and auth rate limiting in `middleware/sanitize.js`
  - Request ID & response-time logger (`middleware/requestLogger.js`)
  - Centralized `AppError` + `errorHandler` handling Mongoose, JWT, and Multer errors
  - JWT authentication & role-based access control (`protect`, `adminOnly`, `authorize`) with `bcryptjs` password hashing
- **Multer File Upload**: `POST /api/properties/upload` handles multi-image property uploads (JPEG, PNG, WebP, AVIF up to 5 MB) with automatic cleanup on property deletion.

### 2. MongoDB & Mongoose (`staysphere/server/models`)
- **Schemas & Relationships**:
  - `User`: Virtual `initials`, `pre('save')` password hashing, `comparePassword`, `findByEmailWithPassword`
  - `Property`: Embedded `location` & `policies` subdocuments, compound + full-text indexes, virtual `reviews` populate, static `getCityStats()` aggregation
  - `Booking`: Embedded `priceBreakdown` subdocument, compound availability index `{ propertyId, status, checkIn, checkOut }`, virtual `nights`, static `hasOverlap()` & `getBookedRanges()`
  - `Review`: References `Property` & `User` with unique compound index `{ propertyId, userId }`, `post('save')` & `post('findOneAndDelete')` middleware recalculating `Property.rating` and `Property.reviewCount` via Aggregation
- **Analytics Aggregations**: `GET /api/properties/admin/stats` computes total counts, booking status breakdown, revenue by property type (`$lookup` + `$group`), and city statistics.

### 3. React Frontend (`staysphere/client`)
- **React 19, Vite, Tailwind CSS v4, React Router v7**
- **State & Custom Hooks**:
  - `AuthContext` (`useReducer` + `useCallback` + `useEffect`)
  - `ToastContext` (`useReducer` global non-blocking notifications)
  - Custom hooks: `useDebounce`, `useLocalStorage`
- **Full-Stack Features**:
  - Server-side search, city/type/price/guests/date availability filtering, sorting, and `Pagination`
  - Property details with gallery, policies, booked-date hints, 12% GST breakdown, multi-method `PaymentModal`, and guest `Reviews`
  - Protected `MyBookings` with status filters, `ConfirmModal` cancellation, and streamed receipt download
  - Protected `Profile` page for updating profile details and changing password
  - Admin-only `AdminDashboard` with Mongoose aggregation analytics, Create/Edit Property modal, Multer upload progress bar, booking status management, and CSV export

---

## Setup & Running Locally

### Prerequisites
- **Node.js** v18+ and **npm** v9+
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas)

### 1. Backend Setup
```bash
cd staysphere/server
cp .env.example .env   # Configure MONGODB_URI, JWT_SECRET, PORT, CLIENT_URL
npm install
npm run seed           # Seeds 3 users, 10 properties, 3 bookings, and 4 reviews
npm run dev            # Runs Express API on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd staysphere/client
npm install
npm run dev            # Runs Vite React app on http://localhost:5173
```

### Demo Credentials
- **Admin:** `admin@staysphere.com` / `admin123`
- **Guest:** `demo@staysphere.com` / `demo1234`

---

## Quality Checks, Testing & Postman

```bash
# Backend ESLint & Supertest API Integration Tests
cd staysphere/server
npm run lint
npm test

# Frontend Oxlint & Production Build
cd staysphere/client
npm run lint
npm run build
```

Import `staysphere/postman_collection.json` into Postman or Insomnia to test every endpoint.
