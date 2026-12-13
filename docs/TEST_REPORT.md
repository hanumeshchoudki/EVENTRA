# Test report

Latest validation: 2026-12-13, using the local PostgreSQL 16 Docker service and the isolated `eventra_test`
database. The application database was not used for tests.

## Backend

Command:

```text
python -m pytest --cov=app --cov-report=term -q
```

Result: **86 tests passed** on Python 3.12.16. Coverage was **92%** (803 statements, 67 missed).
The backend tests connect to `localhost:5433/eventra_test`; test fixtures recreate and clean their tables.

## Frontend

Command:

```text
npm test
```

Result: **49 tests passed across 12 files**.

## Production build

Command:

```text
npm run build
```

Result: succeeded; TypeScript check passed and Vite transformed 1,690 modules in 17.43 seconds.
