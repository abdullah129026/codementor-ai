# CodeMentor AI mobile

Expo shell (Day 3). Thin client over the same `/v1` API as web, same account,
no local ingestion, retrieval, or sandbox logic. Session token in SecureStore
on native; the Expo web build keeps it in localStorage for flow verification.

```bash
npm install
npm start          # Expo dev server, scan with Expo Go or press a/i/w
npm run typecheck
```

API base defaults: Android emulator `http://10.0.2.2:8000`, otherwise
`http://localhost:8000`. On a real phone set `EXPO_PUBLIC_API_URL` to the
backend machine's LAN address. Store accounts start after 21 Jan 2027.
