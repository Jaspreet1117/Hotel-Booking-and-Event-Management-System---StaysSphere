# StaySphere — Teacher & Evaluator Concept Identification Guide

This guide maps **every syllabus concept** directly to the exact file, implementation, API endpoint, and UI screen in the **StaySphere** project so evaluators can verify each topic quickly.

---

## 1. Web Fundamentals
| Concept | Where Implemented |
|---|---|
| Semantic HTML5, Meta tags, Google Fonts | `client/index.html`, `<nav>`, `<main>`, `<article>`, `<footer>` across components |
| CSS3, Flexbox/Grid, Animations, Custom Scrollbar | `client/src/index.css`, Tailwind CSS v4 utilities |
| ES6+ (`const/let`, destructuring, spread, modules) | Across `client/src/` (ES Modules) and `server/` (CommonJS) |
| Async JavaScript, Promises, `async/await` | `Promise.all` parallel API fetching in `Home.jsx`, `AdminDashboard.jsx`, `propertyController.js` |
| Fetch API & Axios | Native `fetch()` for streamed downloads in `client/src/services/api.js`; Axios instance with interceptors |
| NPM, `package.json`, scripts, `.gitignore` | `staysphere/.gitignore`, `server/package.json`, `client/package.json` |

---

## 2. Node.js Fundamentals & Core Modules
| Concept | Where Implemented |
|---|---|
| `http` Module & Server Creation | `http.createServer(app)` in `server/server.js` |
| Event Loop & Non-blocking Metrics | `measureEventLoopLag()` via `setImmediate` + `process.hrtime.bigint()` in `server/controllers/systemController.js` |
| CommonJS vs ES Modules | CommonJS (`require`/`module.exports`) in `server/`; ES Modules (`import`/`export`) in `client/` and `server/eslint.config.mjs` |
| `fs` & `path` Modules | `server/utils/logger.js`, `server/middleware/upload.js`, `server/controllers/systemController.js` |
| Streams & Buffers | `fs.createWriteStream` + `Buffer.from` in `server/utils/logger.js`; `Readable.from(Buffer).pipe(res)` in `server/controllers/bookingController.js` (`receipt` & `export/csv`) |
| `events` & `EventEmitter` | `AppEventBus extends EventEmitter` in `server/events/appEvents.js` writing to `server/logs/audit.log` |
| Process Error Handling & Graceful Shutdown | `SIGINT`, `SIGTERM`, `unhandledRejection`, `uncaughtException` in `server/server.js` |

---

## 3. Express.js & REST APIs
| Concept | Where Implemented |
|---|---|
| Middleware Pipeline & Custom Middleware | `requestLogger.js` (`X-Request-Id` + latency), `sanitize.js` (NoSQL `$`/`.` key stripping + rate limiter) |
| Routing, Route Params, Query Params, Body Parsing | `server/routes/authRoutes.js`, `propertyRoutes.js`, `bookingRoutes.js`, `systemRoutes.js` |
| RESTful CRUD & HTTP Status Codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429`, `500`) | All controllers in `server/controllers/` |
| Centralized Error Handling | `AppError.js`, `asyncHandler.js`, `middleware/errorHandler.js` |
| Validation & Sanitization Libraries | `express-validator` schemas in `server/middleware/validators.js` + `sanitizeInputs` |
| JWT Auth, `bcryptjs` Hashing & RBAC | `authController.js`, `middleware/auth.js` (`protect`, `authorize`, `adminOnly`) |
| File Upload with Multer | `middleware/upload.js` (`diskStorage`, MIME & 5 MB limits) + `POST /api/properties/upload` |
| Postman / Insomnia Collection | `staysphere/postman_collection.json` |

---

## 4. MongoDB & Mongoose
| Concept | Where Implemented |
|---|---|
| Schemas, Models & Validation | `User.js`, `Property.js`, `Booking.js`, `Review.js` |
| Referencing vs Embedding | Referencing (`Booking -> Property/User`, `Review -> Property/User`) + Embedding (`Property.location`, `Property.policies`, `Booking.priceBreakdown`) |
| Compound & Text Indexes | `Property.js` (`{ city: 1, type: 1, basePrice: 1 }`, text index) & `Booking.js` (`{ propertyId: 1, status: 1, checkIn: 1, checkOut: 1 }`) |
| Virtuals, Static Methods & Middleware | `Booking.nights` + `Booking.hasOverlap()`, `Property.getCityStats()`, `Review.calcAverageRating` (`post('save')` & `post('findOneAndDelete')`) |
| Aggregation Pipelines | `Property.getCityStats()`, `Review.calcAverageRating()`, and `getAdminStats` (`$lookup`, `$unwind`, `$group`, `$sum`) |

---

## 5. React & Full-Stack Integration
| Concept | Where Implemented |
|---|---|
| Hooks (`useState`, `useEffect`, `useCallback`, `useRef`, `useContext`, `useReducer`) | `AuthContext.jsx`, `ToastContext.jsx`, `Navbar.jsx`, `ExploreStays.jsx`, `PropertyDetails.jsx` |
| Custom Hooks | `useDebounce.js`, `useLocalStorage.js` |
| React Router v7 (Protected, Admin, Parameterized & Nested Routes) | `App.jsx` (`/property/:id`, `/bookings/:id`, `/profile`, `/admin/*`), `ProtectedRoute.jsx` |
| Error Boundary & Loading/Error States | `ErrorBoundary.jsx`, skeleton loaders in `ExploreStays.jsx`, `ConfirmModal.jsx`, `ToastContext.jsx` |
| Full-Stack CRUD, Upload Progress Bar, Filters & Pagination | `AdminDashboard.jsx` (Create/Edit/Delete + Multer `onUploadProgress` + System/Audit tab), `ExploreStays.jsx` (search, price, guests, amenities, dates, sort, `Pagination.jsx`) |
| Linting & Automated Testing | `server/tests/api.test.js` (`node --test` + `supertest`), `client/tests/bookingUtils.test.js`, `eslint .`, `oxlint` |

---

## Quick Evaluation Demo Flow
1. **Home Page (`/`)**: View live DB property counts, browse property type cards, featured stays, and city aggregations.
2. **Explore Stays (`/explore`)**: Test debounced keyword search, city/type/price/guests/amenities filters, date availability check, sorting, and pagination.
3. **Property Details (`/property/:id`)**: Test live availability check, 12% GST price breakdown, multi-method checkout (`PaymentModal`), and posting/deleting a guest review (watch rating recalculate automatically).
4. **My Bookings (`/bookings` & `/bookings/:id`)**: Filter bookings, open printable Invoice (`/bookings/:id`), stream a `.txt` receipt (`Readable` stream), or cancel a booking to release dates.
5. **Admin Dashboard (`/admin`)**: Login as `admin@staysphere.com` / `admin123` to inspect Mongoose Aggregation charts, upload property images with the Multer progress bar, edit/delete properties, export bookings CSV, and view **System & Audit Logs** (`EventEmitter` + Node `http` metrics).
