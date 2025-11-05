# Database Schema

**Architectural Note:** The UMS Login system does NOT maintain an application-specific database. All user data is stored and managed by external identity providers (Keycloak and Clerk). The application interacts with user data exclusively through provider APIs, implementing a **database-less backend** pattern.

## Rationale for Database-less Architecture

**Why No Application Database?**

1. **Scope Appropriateness:** The PRD defines a minimal authentication system with no features requiring custom data persistence (no user profiles, preferences, session history, audit logs in MVP)

2. **Leverage Provider Capabilities:** Keycloak and Clerk are purpose-built identity platforms with optimized user storage, indexing, and query capabilities. Re-implementing this in a separate database would be redundant.

3. **Simplified Architecture:** Eliminates database setup, migration management, ORM configuration, and connection pooling complexity—reducing "out-of-box working" setup steps (NFR10 compliance)

4. **Security by Delegation:** User credentials (password hashes) never touch application code or databases—handled entirely by battle-tested identity platforms (NFR7 requirement)

5. **Stateless Backend:** Enables true stateless API design with no database connections to manage or connection pool exhaustion concerns

---
