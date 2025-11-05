# Introduction

This document outlines the complete fullstack architecture for **UMS Login**, including backend systems, frontend implementation, and their integration. It serves as the single source of truth for AI-driven development, ensuring consistency across the entire technology stack.

This unified approach combines what would traditionally be separate backend and frontend architecture documents, streamlining the development process for modern fullstack applications where these concerns are increasingly intertwined.

## Starter Template or Existing Project

**Analysis:** This is a **greenfield project** without an existing codebase or specific starter template requirement.

**Decision:** Create custom monorepo structure rather than using opinionated starters (T3 Stack, MERN, etc.) for the following reasons:

1. **Dual Identity Provider Integration**: The Keycloak + Clerk integration pattern is non-standard and unlikely to be pre-configured in any existing starter template
2. **BMAD Code Generation Validation**: Using a starter template would obscure whether BMAD can generate quality code from scratch, which is the primary project goal (NFR10: code must work out-of-the-box)
3. **Minimal Scope**: The project's intentionally limited feature set (email/password auth only) doesn't require the full ecosystem that starters provide
4. **Clear Dependency Control**: Starting from scratch ensures every dependency is justified and documented, supporting the "out-of-the-box working" requirement

**Status:** N/A - Greenfield project with custom monorepo structure

## Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-11-04 | 1.0 | Initial architecture document created from PRD | Winston (Architect) |

---
