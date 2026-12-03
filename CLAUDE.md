# Bunzl AI Hub – Repository Guidance

This repository contains the Bunzl Unified AI Portal: a centralized React SPA for accessing multiple AI applications with centralized token quota governance, implemented according to the technical specification in `docs/IMPLEMENTATION_SPEC.md`.

## Quick Reference

- **Frontend**: React 19 + TypeScript + Vite (src/)
- **Backend**: .NET 8 ASP.NET Core (backend/) – foundation to be created in Phase 1
- **Database**: SQL Server with EF Core migrations (backend/src/Bunzl.AIHub.Infrastructure/)
- **Authentication**: Entra ID + MSAL (integration to be implemented in Phase 2)
- **API**: Single ASP.NET Core host with Auth, Gateway, and Admin logical services
- **Existing**: React frontend POC with demo data in localStorage, complete UI, all pages built
- **Missing**: .NET backend, SQL Server, real authentication, real quota enforcement, module integrations

## Structure & Standards

### Frontend (Existing)

```
src/
  App.tsx                          # Root component with routing, auth state, portal layout
  App.css                          # Tailwind + custom theme
  components/
    Header.tsx                     # Logo, session info, quota display, sign-out
    Sidebar.tsx                    # Collapsible nav, demo banner
    MetricCard.tsx                 # Stat tiles
  pages/
    Home.tsx                       # Application cards grid
    ApiUsage.tsx                   # Quota + usage history
    ApiSettings.tsx                # Notification preferences
    MyProfile.tsx                  # Employee details
    Help.tsx                       # Support
    ApiAdmin.tsx                   # User search, permissions, quotas, reports
    DemoModule.tsx                 # Iframe placeholder for apps
  services/
    api.ts                         # API client (fetch wrapper + parsing)
    demo.ts                        # In-browser demo implementation (dev only)
  config/
    demoEmployees.ts               # Demo user fixtures
  auth/ [NEW in Phase 2]
    msalConfig.ts                  # MSAL configuration
    AuthProvider.tsx               # MSAL context wrapper
    ProtectedRoute.tsx             # Route guard component
  hooks/ [NEW in Phase 2]
    useQuota.ts                    # Quota data hook
    useModules.ts                  # Module list hook
    useSession.ts                  # Session lifecycle hook
e2e/
  dashboard.spec.ts                # Playwright tests
  login.spec.ts
public/assets/
  bunzl-logo.png
```

### Backend (To Create in Phase 1)

```
backend/
  Bunzl.AIHub.sln
  src/
    Bunzl.AIHub.Api/               # HTTP layer
      Program.cs                   # DI, middleware, endpoints
      appsettings.json             # Production config
      appsettings.Development.json # Development overrides
      Controllers/
        AuthController.cs          # GET /api/auth/me
        ModulesController.cs        # GET /api/modules
        SessionsController.cs       # POST /sessions/start, heartbeat, end
        GatewayController.cs        # POST /api/gateway/{moduleName}/invoke
        UsageController.cs          # GET /api/usage/*, quota endpoints
        QuotaController.cs          # GET /api/quota (may be in UsageController)
        AdminController.cs          # /admin/users, /admin/permissions, /admin/quotas, /admin/reports
        SettingsController.cs       # GET/PUT /api/settings
      Middleware/
        ProblemDetailsMiddleware.cs # Error handling
      Authorization/
        HubPolicies.cs             # Authorization policies

    Bunzl.AIHub.Application/       # Business logic layer
      Contracts/
        Requests/
          StartSessionRequest.cs
          InvokeGatewayRequest.cs
          etc.
        Responses/
          SessionResponse.cs
          QuotaResponse.cs
          etc.
      Interfaces/
        IIdentityService.cs
        IPermissionService.cs
        IQuotaService.cs
        ITokenTrackingService.cs
        ISessionService.cs
        IModuleService.cs
        IAdminService.cs
        IReportingService.cs
        IPricingService.cs
        IModuleAdapter.cs          # Must be in Application, implementations in Infrastructure
      Services/
        IdentityService.cs         # Entra ID → User resolution
        PermissionService.cs       # Permission checks
        QuotaService.cs            # Reservation and settlement logic
        TokenTrackingService.cs    # Usage recording
        SessionService.cs          # Session lifecycle
        ModuleService.cs           # Module registry
        AdminService.cs            # Admin operations
        ReportingService.cs        # Usage reports
        PricingService.cs          # Model pricing lookups

    Bunzl.AIHub.Domain/            # Entities and enums (no logic)
      Entities/
        User.cs
        Department.cs
        Role.cs
        UserRole.cs
        AiModule.cs
        QuotaGroup.cs
        UserModulePermission.cs
        ModuleSession.cs
        MonthlyQuotaUsage.cs
        QuotaReservation.cs
        TokenUsage.cs
        ModelPricing.cs
        AuditLog.cs
        UserSettings.cs
      Enums/
        SessionStatus.cs
        ReservationState.cs
        RoleType.cs

    Bunzl.AIHub.Infrastructure/    # Persistence and adapters
      Persistence/
        ApplicationDbContext.cs     # EF Core DbContext
        Configurations/            # EF fluent mapping (one per entity)
          UserConfiguration.cs
          AiModuleConfiguration.cs
          etc.
        Migrations/
          *Migration.cs            # EF Core migrations
      Adapters/
        IModuleAdapter.cs          # [Interface must be in Application, impl here]
        FakeModuleAdapter.cs       # Deterministic test adapter
        SparkModuleAdapter.cs      # Real Spark integration
        etc.
      Identity/
        DevelopmentAuthenticationHandler.cs
      Jobs/
        ReservationReconciliationJob.cs
        SessionExpiryJob.cs

  tests/
    Bunzl.AIHub.UnitTests/         # xUnit tests
    Bunzl.AIHub.IntegrationTests/  # SQL Server integration tests
```

### Documentation

```
docs/
  IMPLEMENTATION_SPEC.md           # Authoritative spec (provided)
  TECHNICAL_DESIGN.md              # Detailed architecture (provided)
  Technical_Architecture.docx      # Approval document (provided)
  Architecture_reference.png       # Diagram (provided)
  [Add OpenAPI/Swagger when Phase 1 complete]
```

### Infrastructure & CI/CD (Phase 7)

```
infra/
  main.bicep                       # Azure infrastructure as code
apim/
  policies.xml                     # APIM JWT validation policies
azure-pipelines.yml               # CI/CD pipeline
```

## Work Protocol

### Before Each Phase
1. List all files to create/modify
2. State assumptions (what must be true for this phase)
3. List dependencies (what must be done first)
4. Define test strategy for the phase

### During Each Phase
- Make small focused commits with clear messages
- Preserve existing functionality; don't overwrite without reason
- Never commit secrets, generated dist, or unrelated formatting
- Run tests and lint locally before committing

### After Each Phase
1. List all files changed
2. Provide commands executed (copy/paste from terminal)
3. Report test results (pass/fail counts)
4. Document limitations and open questions
5. Describe next step clearly
6. Wait for approval before proceeding

## Non-Negotiable Requirements

- Preserve Bunzl branding, CSS, logo, navigation, responsive layout, existing screens
- Use Microsoft SQL Server (not PostgreSQL)
- Keep React at repository root; backend under backend/
- Use one APIM with multiple operations (not separate APIM per module)
- Use Entra access tokens (not custom token issuer)
- Never send bearer tokens in URLs
- Never trust browser-reported token usage or user IDs
- Local demo identity impossible to enable outside Development

## Development Setup

```bash
# Frontend
npm ci
npm run dev              # Vite on http://localhost:5173
npm run lint
npm test
npm run build
npm run test:e2e

# Backend (after Phase 1)
dotnet restore backend/Bunzl.AIHub.sln
dotnet build backend/Bunzl.AIHub.sln
dotnet test backend/Bunzl.AIHub.sln
dotnet ef database update --project backend/src/Bunzl.AIHub.Infrastructure --startup-project backend/src/Bunzl.AIHub.Api
dotnet run --project backend/src/Bunzl.AIHub.Api
```

## Current State Summary

**What Works:**
- Complete React frontend POC with 7 AI applications
- All pages (Home, Usage, Settings, Profile, Help, Admin)
- Demo employee authentication (3 users)
- In-browser localStorage persistence
- Tailwind styling with Bunzl branding
- E2E tests with Playwright
- Responsive mobile layout

**What Doesn't Exist:**
- .NET 8 backend solution
- SQL Server database
- Real Entra ID integration (MSAL)
- Actual quota enforcement (reservation + settlement)
- Real API endpoints (all calls fail outside demo mode)
- Module integrations (Spark, AskNexa, etc.)
- Azure infrastructure
- CI/CD pipeline
- Production deployment

**What's Blocked:**
- Phase 2 (Identity) needs Entra ID registration (from Identity team)
- Phase 3 (Quota) needs SQL Server instance (from Ops/DBA)
- Phase 4 (Spark) needs launch URL and metering contract (from Spark owner)
- Phases 5+ need APIM, Key Vault, pricing data, approval from multiple teams

## Phases & Gates

0. ✅ Inspect repo, baseline npm, record findings, plan (THIS PHASE)
1. 🚧 Add backend solution, DI, health, SQL migrations, seed data, tests
2. ⏳ Entra + MSAL, identity service, profile, module permissions
3. ⏳ Quota reservations, settlement, pricing, fake adapter, concurrency tests
4. ⏳ Sessions, launch, usage, quota refresh; connect existing UI
5. ⏳ Admin permissions/quotas, audit, reports
6. ⏳ Spark sandbox integration; repeat for AskNexa, MatchPoint, Scout
7. ⏳ APIM policies, Key Vault, monitoring, CI/CD, security/load tests, release approval

Each phase must pass acceptance gates before moving to the next.

## Key Contacts & External Dependencies

- **Identity Team**: Entra AD registration, tenant ID, scopes
- **Platform Team**: APIM endpoint, JWT policies, routing
- **DBA/Ops**: SQL Server instance (dev/staging)
- **Spark Owner**: Launch URL, auth contract, metering integration
- **Module Owners**: AskNexa, MatchPoint, Scout integration details
- **Finance**: Model pricing, quota policy approval
- **Security**: Data retention, compliance review
- **Azure Team**: Infrastructure provisioning (Phase 7)

## Questions & Decisions

Refer to `docs/IMPLEMENTATION_SPEC.md` section "Open Decisions" for unverified items:
- Quota scope/reset authority
- Existing APIM integration overlap
- Actual app URLs and authentication flows
- Department/role provisioning strategy
- Model pricing and cost tracking
- Service topology and Azure sizing
- Module exit integration details

Do not silently make architectural assumptions; confirm with stakeholders.

---

**Start**: Ask Claude to read this file and begin Phase 0 (inspection and planning).  
**Next**: After Phase 0 approval, proceed to Phase 1 (backend foundation).
