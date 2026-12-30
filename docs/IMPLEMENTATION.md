# Implementation and acceptance plan

## Architecture
React browser UI -> Express JSON API -> SQLite. Authentication uses signed JWTs and scrypt password hashes. Server checks role and teacher timetable before allowing QR session changes. Room availability is derived from open session records, not physical sensors. Campus time is Asia/Karachi.

## Data model
```mermaid
erDiagram
 USERS ||--o{ TIMETABLE : teaches
 USERS ||--o{ SESSIONS : starts
 ROOMS ||--o{ TIMETABLE : hosts
 ROOMS ||--o{ SESSIONS : records
 COURSES ||--o{ TIMETABLE : schedules
 SECTIONS ||--o{ TIMETABLE : groups_by_name
 SECTIONS ||--o{ USERS : groups_by_name
```
Section associations use names with application-level validation rather than foreign keys. Unique partial indexes prevent multiple active sessions per room or teacher.

## Acceptance checklist (manual, not yet executed)
1. Install dependencies, build, and launch. Sign in as each demo role.
2. Admin: create and edit room, course, section, user and timetable. Confirm conflicting schedules are rejected; verify referenced records cannot be deleted.
3. Schedule a class for the current campus time. Print the room QR. Sign in as teacher and start session; check another teacher or incorrect room is rejected.
4. Sign in as student in a separate browser; verify occupancy changes within five seconds. End the session and verify availability returns.
5. Admin: close an abandoned session in Session history. Confirm history persists after restart.
6. Teacher: schedule a class within 15 minutes and verify in-app reminder and optional browser notification.
7. Change profile and password; confirm old password no longer works. Verify student cannot call admin APIs.
8. Test camera on localhost or HTTPS, mobile layouts, empty lists, invalid inputs and network interruptions.

## Remaining work
True background web push requires a service worker, push subscriptions, VAPID or Firebase credentials and a deployed HTTPS origin; it is not included. No email password recovery, WebSocket transport, or analytics charts. The current build uses polling. Production deployment requires HTTPS, rate limiting, secret management, backup procedures, demo account removal and full security testing. Obtain supervisor approval for the web/SQLite stack replacing Flutter/Supabase.
