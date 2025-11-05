# Monitoring and Observability

## Monitoring Stack

- **Frontend Monitoring:** Browser console logging (development), no production monitoring in MVP
- **Backend Monitoring:** Pino structured JSON logging to stdout
- **Error Tracking:** No Sentry/Datadog in MVP; errors logged to console and could be aggregated post-MVP
- **Performance Monitoring:** No APM (Application Performance Monitoring) in MVP; manual timing logs for critical paths

## Key Metrics

**Frontend Metrics (Manual Observation in MVP):**
- Core Web Vitals (LCP, FID, CLS) - measured in browser DevTools
- JavaScript errors - visible in browser console
- API response times - visible in Network tab
- User interactions - no analytics tracking in MVP

**Backend Metrics (Logged via Pino):**
- Request rate - logged per request
- Error rate - logged when errors occur
- Response time - logged with request completion
- Database query performance - N/A (no app database)

---
