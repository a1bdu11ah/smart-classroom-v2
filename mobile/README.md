# Class-Sync for FYM University

Run the Express server with `npm start` from the parent directory. The app uses the same accounts and records as the web dashboard.

## Flutter browser demo

From this folder run `flutter build web --base-href /mobile/ --no-tree-shake-icons` and visit http://localhost:3001/mobile/ on the server computer. Use localhost or HTTPS for camera access.

## Android

Run `flutter run` on an Android emulator. Debug builds default to http://10.0.2.2:3001. For a physical phone, use `flutter run --dart-define=API_ORIGIN=https://your-server` with the server's reachable origin. Camera permission is required for teacher scans.

## Demonstration

1. In the web dashboard, create a scheduled class for the current Karachi time with a linked teacher and room. Under Classrooms, edit the room to paste a Google Maps share link and display its QR code.
2. Sign in as the teacher on a second device. Scan the classroom QR to start, then scan again to end.
3. Open Attendance as an administrator. Times use Karachi time. No scan means the scheduled window ended without a recorded check-in. Unlinked means the timetable needs a teacher or room account association. Historical comparisons use the current weekly schedule. Administrator closures are marked from this version onward.
4. Sign in as a student to search rooms or view the section timetable. Open map appears for rooms with saved pins.

Run `flutter test --platform chrome` for the mobile layout check.
