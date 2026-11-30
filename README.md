# React + TypeScript + Vite

## Bunzl Unified AI Portal

The development demo runs entirely in the browser. Applications open in separate
tabs; no real authentication, AI provider, or notification service is used.
The selected employee is saved under `bunzl-demo-session` and restored after a
refresh. Demo usage, sessions, and preferences are saved separately under
`bunzl-demo-local-service-v1`. If present, usage totals from the earlier
`bunzl-demo-v1` prototype are used as the initial balance; that key is never
changed or deleted. Earlier request history and preferences are not imported.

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
The three employee names use the existing shared demo account and usage balance;
their IDs are presentation-only and do not provide real authentication or
per-employee permissions. Logout clears the selected employee session only.
Settings contains the shared demo notification preferences; My Profile shows
the selected employee's details. Employee email addresses are unconfigured until
added to the employee configuration.
Open Spark, submit a request in the new tab, select **Exit session**, and return
to the portal. The session summary and refreshed quota will appear.

The frontend demo does not need the mock API. Its data is shared between demo
profiles in the same browser and remains after logout. Vite's `/api` proxy is
retained for the separate API-backed integration paths. The demo is not real
authentication, authorization, or production metering. Avoid entering sensitive
information.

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

### Production integration status

Production sign-in intentionally shows an unavailable message rather than
falling back to mock authentication. Entra/MSAL sign-in and token exchange,
approved APIM and module URLs, real module session integration, complete
reporting/sorting, and production API contract validation remain unimplemented.
The demo admin editor uses the administrator's assigned modules as its registry
and does not permit self-editing; a production admin registry and quota-group
contract must be confirmed. The mock API and its demo identities must never be deployed as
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
