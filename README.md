# React + TypeScript + Vite

## Bunzl AI Hub

The development demo runs entirely in the browser. Applications open in separate
tabs; no real authentication, AI provider, or notification service is used.
The selected employee is saved under `bunzl-demo-session` and restored after a
refresh. Demo users, roles, assignments, quotas and requests are saved under
`bunzl-demo-management-v1`; usage, sessions and preferences are stored per user
under `bunzl-demo-local-service-v2:<employee-id>`. Old `bunzl-demo-v1` and
`bunzl-demo-local-service-v1` data are left untouched. Their usage is unassigned,
not attributed to any employee; old shared notification preferences are used as
initial defaults for each employee when available.

### Run the demo

Install Node.js 24 or newer. From the project folder run:

```sh
npm install
```

Start the frontend:

```sh
npm run dev
```

Open the frontend address printed by Vite. Choose an employee and select Login.
Syed and Sanjay are the initial administrators; the other three users are
employees. Administrators can manage demo users, roles, applications, quotas and
token requests. Approved token requests increase the recurring monthly quota.
New users start with all seven applications and a quota of 1,000,000 tokens.
Each demo user has separate usage and preferences. Subscription details are not
configured. Logout clears the selected employee session only.
Open Spark, submit a request in the new tab, select **Exit session**, and return
to the portal. The session summary and refreshed quota will appear.

The frontend demo does not need the mock API. Data remains in the browser after
logout. Role and action checks simulate the intended workflow, but anyone using
the browser can select an administrator or change local data; they do not
provide security or privacy. Do not enter sensitive information. Vite's `/api`
proxy is retained for separate API-backed integration paths.

The floating feedback form is a browser-only demo. It stores submissions under
`bunzl-demo-feedback-v1:<employee-id>` and does not send them to a server.
Emails that are not configured in a profile must be entered in the form. No
employee-facing feedback list is provided; browser storage is not private from
other people using the same browser.

Pulse, Nova AI, and Atlas appear with placeholder descriptions and zero initial
usage. Configure `VITE_PULSE_URL`, `VITE_NOVA_AI_URL`, and `VITE_ATLAS_URL` with
approved absolute HTTP(S) URLs to enable their links; leave them empty until the
integrations are available. Their descriptions can be set using the corresponding
`VITE_PULSE_DESCRIPTION`, `VITE_NOVA_AI_DESCRIPTION`, and
`VITE_ATLAS_DESCRIPTION` variables. Restart Vite after changing these values.
These external links do not yet report usage to the portal; merely configuring a
URL does not provide token metering or authentication.

### Verify

```sh
npm run build
npm run lint
npm test
npm run test:mock
npx playwright install chromium --only-shell
npm run test:e2e
```

Browser tests start only Vite on port 4174.
To additionally test configured and invalid application URLs without contacting
an external service, run the following in PowerShell:

```powershell
$env:TEST_CONFIGURED_INTEGRATIONS='1'
$env:VITE_PULSE_URL='https://example.test/pulse'
$env:VITE_PULSE_DESCRIPTION='Configured test description'
$env:VITE_NOVA_AI_URL='javascript:alert(1)'
npx playwright test dashboard.spec.ts --grep 'configured integrations validate'
```

Clear these test environment variables afterwards.

### Production integration status

Production sign-in intentionally shows an unavailable message rather than
falling back to mock authentication. Entra/MSAL sign-in and token exchange,
approved APIM and module URLs, real module session integration, complete
reporting/sorting, and production API contract validation remain unimplemented.
The browser-only admin editor is not production authorization; a production
admin registry and quota-group contract must be confirmed. The mock API and its demo identities must never be deployed as
production security controls. Confirm the contracts and issuer/audience with
the backend and APIM owners. `.env.example` lists placeholders; never put
secrets in Vite environment variables.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
