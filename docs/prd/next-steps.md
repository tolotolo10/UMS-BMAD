# Next Steps

## UX Expert Prompt

Please review the UMS Login Product Requirements Document (docs/prd.md) and Project Brief (docs/brief.md) to create a comprehensive UX/UI design specification. Focus on:

1. **Design System** - Define visual language (colors, typography, spacing) for the authentication interface
2. **Component Design** - Create detailed specifications for login form, buttons, error messages, success page
3. **Interaction Patterns** - Document hover states, loading states, transitions, and micro-interactions
4. **Responsive Behavior** - Specify exact breakpoints and layout adaptations for mobile/desktop
5. **Accessibility** - While WCAG compliance is deferred, document baseline accessibility considerations (focus states, keyboard navigation, ARIA labels)
6. **Error UX** - Design error message display strategy (toast vs inline vs modal) with specific timing and animation

**Deliverable:** UX Design Document that provides actionable guidance for frontend implementation without requiring additional design decisions during development.

## Architect Prompt

Please review the UMS Login Product Requirements Document (docs/prd.md) and Project Brief (docs/brief.md) to create a comprehensive technical architecture specification. Your architecture should address:

1. **Keycloak + Clerk Integration Pattern** - Confirm or refine the "Keycloak primary with Clerk UI layer" approach; document exact data flow for registration and login
2. **Token Management Architecture** - Specify which provider issues tokens, token validation flow, storage strategy, and expiration handling
3. **Error Normalization Design** - Create error mapping table: Keycloak error codes → User messages, Clerk error codes → User messages
4. **API Layer Design** - Detail backend architecture including middleware stack, error handling flow, and request/response transformation
5. **Frontend Architecture** - Define React component structure, state management approach, routing strategy, and API client design
6. **Data Flow Diagrams** - Create visual representations of registration flow, login flow, error flow, and token validation flow
7. **Security Architecture** - Document CORS strategy, input sanitization approach, token security, and attack surface mitigation
8. **Testing Strategy** - Confirm unit + integration testing approach for dual-provider integration; specify mock vs live API testing strategy
9. **Deployment Architecture** - Detail Docker Compose setup for local Keycloak, environment configuration, and service orchestration

**Critical Decision Required:** Confirm dual-provider integration is architecturally sound or recommend fallback to single-provider (Keycloak OR Clerk) per PRD guidance.

**Deliverable:** Architecture Document that enables Dev agent to implement all 12 stories without architectural ambiguity, meeting NFR10 (code works out-of-the-box without modifications).

---

**PRD Version:** 1.0
**Status:** ✅ COMPLETE - READY FOR ARCHITECT
**Date:** 2025-11-03
**Author:** John (PM Agent)

*Generated using BMAD™ PM Agent Workflow*

