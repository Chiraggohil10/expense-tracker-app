# Expense Tracker Mobile App (React Native)

Android application for the Personal Business Expense Tracker built with **React Native (JavaScript)**, **React Navigation**, **Axios**, and **AsyncStorage**.

## Setup

1. Copy `.env.example` to `.env` and set `API_BASE_URL`:
   ```env
   API_BASE_URL=https://your-backend.onrender.com
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run lint & tests:
   ```bash
   npm run lint
   npm test
   ```
4. Build Android Release APK:
   ```bash
   cd android
   ./gradlew assembleRelease --no-daemon
   ```
