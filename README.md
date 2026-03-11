# Safety Dashboard Frontend (Angular)

This is a real-time style Angular frontend for **Digital Work Permit + Gas Sensors (Lite)**.

## Included

- Work Permit Safety Dashboard layout similar to your design image
- Components:
  - `PermitList`
  - `GasPanel`
  - `StatusBadge`
  - `GasTrendChart`
- Mock dataset with polling every 3 seconds (no physical sensors required)
- Auto suspend behavior when unsafe reading is generated:
  - CO > 50 ppm
  - O2 < 19.5%
  - H2S > 10 ppm
- API-ready Angular service (`PermitApiService`) with your backend endpoint mappings

## Project Path

- `safety-dashboard/`

## Run

From `safety-dashboard` folder:

```bash
npm install
npm start
```

Open: `http://localhost:4200`

## Backend Integration (Later)

The app currently uses `MonitoringDataService` (mock mode) for dataset + polling.

When your Spring Boot backend is ready to connect in UI, switch data source in `app.component.ts` to use `PermitApiService` calls and map responses into the same view model shape.

## API Endpoints Prepared

`PermitApiService` already contains methods for:

- permits list / create / update / suspend / resume / unsafe / nearing expiry
- workers list
- readings latest + ingest
- current status

Base URL configured:

- `http://localhost:8080/api`
