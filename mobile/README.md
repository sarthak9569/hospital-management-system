# CareQueue Mobile (Expo)

Mobile app for the hospital queue system — Join queue, check status, Doctor dashboard, Admin, Kiosk, and IVR simulation.

## Setup

1. **Install dependencies**
   ```bash
   cd mobile
   npm install
   ```

2. **Start the backend** (from project root)
   ```bash
   # Start your existing backend on port 5000
   ```

3. **Configure API URL**  
   Edit `src/utils/api.js` if your backend is not at `http://localhost:5000`:
   - **Android emulator:** use `http://10.0.2.2:5000` instead of `localhost`
   - **Physical device:** use your machine’s LAN IP (e.g. `http://192.168.1.x:5000`)

4. **Run the app**
   ```bash
   npx expo start
   ```
   Then scan the QR code with Expo Go (Android/iOS) or press `a` for Android emulator / `i` for iOS simulator.

## Screens

- **Join** — Register in queue (name, phone, department). Sample data button for quick testing.
- **My Status** — Enter queue number + department to see position and estimated wait.
- **Doctor** — Select department, see current patient, call next, mark complete. Auto-refresh.
- **More → Admin** — Overview stats, doctors, full queue, QR code generation, reset queue.
- **More → Kiosk** — Full-screen kiosk flow: Get Token → name + department → success with queue number.
- **More → IVR** — Simulate IVR calls: sample callers, keypad, register/check status.

## Stack

- Expo SDK 51, React Native
- React Navigation (bottom tabs + stack)
- Axios for API (same backend as web)

The existing `frontend` web app is unchanged; this mobile app uses the same API.
