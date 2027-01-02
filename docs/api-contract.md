# CodeMentor AI API contract

Version: `v1`, path prefix `/v1` for all product endpoints. Additive changes only inside v1.
One API serves web and mobile. Citations are mandatory in every answer payload, no toggle exists at any level.

## Error format (every error, no exceptions)

```json
{"error": {"code": "not_found", "message": "Human readable.", "details": [{"field": "body.url", "issue": "..."}]}}
```

`details` is optional, present for validation errors. Submitted values are never echoed back.

| Status | code | Meaning |
|---|---|---|
| 400 | bad_request | Malformed request |
| 401 | unauthorized | Not signed in |
| 403 | forbidden | Signed in, plan gate or permission blocks it |
| 404 | not_found | Resource does not exist or is not yours |
| 409 | conflict | State conflict, for example duplicate signup |
| 422 | validation_error | Field validation failed, see details |
| 429 | rate_limited | Anti-bombing cap hit, `Retry-After` header set |

Plan gates (free caps, premium, organization) are checked server-side before any expensive
model, embedding, or sandbox call. A gate refusal is 403 with code `plan_gate` and a message
naming the cap. Hard caps and credits both apply, whichever hits first.

## Implemented

- `GET /health` returns `{"status": "ok", "service": "codementor-api", "version": "v1"}`.
- Auth (Day 2): `POST /v1/auth/signup` (201), `POST /v1/auth/login`, `POST /v1/auth/logout` (204, revokes session), `GET /v1/auth/me`. Opaque session token: httpOnly cookie for web, `Authorization: Bearer` for mobile, same server-side session row, stored hashed, 30-day expiry. Signup and login return `{user, allowance, token}`; plan starts `free` and cannot be set from client input. Duplicate email is 409; wrong password and unknown email return the same generic 401. CORS allows only the configured web origins (`CORS_ORIGINS`, local defaults web :3000 and Expo web :8081) with credentials, never `*`.

## Planned surface (built on the plan day named, contract fixed now)

- Repositories, Day 5: `POST /v1/repositories` (202, ingestion job), `GET /v1/repositories`,
  `GET /v1/repositories/{id}`, `DELETE /v1/repositories/{id}`. Public GitHub URLs only,
  index pinned to a commit SHA, no GitHub credentials stored.
- Chat, Days 9 to 11: `POST /v1/repositories/{id}/questions` streams a cited answer.
  Every factual claim carries citations `{file_path, start_line, end_line}` validated
  mechanically before display. Weak evidence returns a plain refusal, never a guess.
- Visualizer, Days 13 to 14: `GET /v1/repositories/{id}/graph`
- Interviewer, Days 15 to 17: `POST /v1/repositories/{id}/interview/questions`,
  `POST /v1/interview/answers` (sandbox scored, free plan zero runs)
- Allowance, Day 21: `GET /v1/allowance`

Collections paginate with `?cursor=` and return `{"items": [...], "next_cursor": null}`.
