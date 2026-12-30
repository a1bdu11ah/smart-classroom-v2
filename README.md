# Smart Classroom Management System — V2
React + Express + SQLite, JavaScript throughout. Local FYP prototype for FYM University.

## Start in VS Code
1. Install Node.js 22.13 or newer.
2. Open this folder in VS Code and run `npm install`.
3. Run `npm run dev` and open http://localhost:5173.
4. For a production-style local build: `npm run build`, then `npm start`, open http://localhost:3001.

Demo accounts: admin@fym.test, teacher@fym.test, student@fym.test. All use `Demo12345!`. Do not deploy demo credentials. SQLite initializes automatically at `data/classroom.sqlite`. Back up with the server stopped. Set JWT_SECRET to a strong secret for persistent sessions.

## V2 improvements
Admin editing and validation; timetable day filtering; session history and admin session recovery; profile and password changes; campus-time reminders; separate frontend components and admin routes; responsive styling; automated rule tests.

## Demo
Admin creates a timetable for the current campus time, opens Classrooms and prints the room QR. Teacher opens Scan QR and starts a session using the QR or its text. Student sees occupied status within five seconds. Teacher ends the session with the same QR. Camera needs localhost or HTTPS. Teacher reminders work while the app is open; browser notifications require permission.

## Tests and limitations
Run `npm test` for three rule tests. These passed on Node 22.16. Dependency installation was blocked by network/DNS restrictions in the authoring environment; the Vite build and full browser/API workflows have not been verified. See docs/IMPLEMENTATION.md for manual acceptance tests, architecture and remaining work. Background push, email recovery, WebSockets and production deployment are not included. Static QR codes can be copied and do not prove physical presence. The original Flutter/Supabase proposal needs supervisor approval for the stack change.
