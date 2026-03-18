# HRFlow E2E Test Suite

## Overview
End-to-end tests using **Playwright** covering authentication, RBAC, UI flows, database interactions, error handling, and edge cases.

## Test Files
| File | Coverage |
|------|----------|
| `auth.spec.ts` | Login, logout, session persistence, invalid credentials |
| `rbac.spec.ts` | Role display, nav filtering, page access by role |
| `ui-flows.spec.ts` | Landing page, dashboard, navigation, protected routes, 404 |
| `database.spec.ts` | Data loading, API calls, response validation |
| `error-handling.spec.ts` | Network failures, unauthorized access, invalid inputs |
| `edge-cases.spec.ts` | Expired session, corrupted token, responsive, rapid nav |

## Prerequisites
1. A running instance of the app (local or preview)
2. A test user created in the database (default: `hr@test.com` / `test123456`)
3. Playwright installed: `npx playwright install`

## Environment Variables
```bash
# Optional — override defaults
export TEST_USER_EMAIL="hr@test.com"
export TEST_USER_PASSWORD="test123456"
export TEST_USER_ROLE="hr"
```

## Running Tests

### Locally
```bash
# Install browsers (first time only)
npx playwright install

# Run all E2E tests
npx playwright test e2e/

# Run specific test file
npx playwright test e2e/auth.spec.ts

# Run with UI mode
npx playwright test e2e/ --ui

# Run headed (see browser)
npx playwright test e2e/ --headed

# Run with HTML report
npx playwright test e2e/ --reporter=html
```

## CI Configuration
The `playwright.config.ts` in the project root is already configured. For CI, add to your workflow:

```yaml
# .github/workflows/e2e.yml
name: E2E Tests
on: [push, pull_request]
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run build
      - run: npx playwright test e2e/
        env:
          TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}
          TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}
          TEST_USER_ROLE: hr
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/
```

## Setup & Teardown
- Tests use `test.beforeEach` for login setup where needed
- No global database mutations — tests are read-only against seeded data
- Session cleanup happens naturally via logout tests or fresh browser contexts
