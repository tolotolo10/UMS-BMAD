# Security and Performance

## Security Requirements

**Frontend Security:**
- **CSP Headers:** `default-src 'self'; connect-src 'self' https://api.clerk.com; script-src 'self' 'unsafe-inline'` (Vite dev requires unsafe-inline)
- **XSS Prevention:** React's built-in escaping, no dangerouslySetInnerHTML usage
- **Secure Storage:** No sensitive data in localStorage; auth tokens in httpOnly cookies only

**Backend Security:**
- **Input Validation:** express-validator on all endpoints (email format, password length, SQL injection prevention)
- **Rate Limiting:** Not implemented in MVP (deferred to post-MVP; can add express-rate-limit)
- **CORS Policy:** Whitelist only frontend origin: `cors({ origin: process.env.CORS_ORIGIN, credentials: true })`

**Authentication Security:**
- **Token Storage:** httpOnly cookies with Secure and SameSite=Strict flags
- **Session Management:** JWT with 24-hour expiration, no refresh tokens in MVP
- **Password Policy:** Minimum 8 characters (FR1), delegated to Keycloak/Clerk for hashing (bcrypt)

## Performance Optimization

**Frontend Performance:**
- **Bundle Size Target:** <500KB gzipped (React + Vite optimizations)
- **Loading Strategy:** Code splitting by route (React.lazy for pages)
- **Caching Strategy:** Service Worker not implemented (MVP); browser HTTP caching for static assets

**Backend Performance:**
- **Response Time Target:** <1 second for authentication (NFR2)
- **Database Optimization:** N/A (no application database; Keycloak/Clerk handle indexing)
- **Caching Strategy:** No Redis/in-memory cache in MVP; API responses not cached (auth operations are infrequent)

---
