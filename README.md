# Python30

A personal, browser-local Python learning workspace built with React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, and the YouTube IFrame Player API.

## Run locally

Use Node.js 22.13 or newer and npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173. Keep the same browser profile, hostname, and port to access the same saved workspace.

## Study workflow

Select a day in the dashboard or curriculum. Continue learning opens the assigned video segment with independent exercises and lesson notes. Mark the lesson complete to queue reviews at 1, 3, and 7 days. Track the four daily activities independently. Their suggested budgets are 40 minutes of lecture, 30 minutes of concept work, 90 minutes of coding, and 20 minutes of revision. Shorter video segments leave room for replay and recall.

Use **Study activity** to log a session manually or start the timer. The timer records elapsed time while the workspace is visible, saves periodically, and pauses when hidden. The streak reflects recorded study activity. All analytics start at zero.

Practice offers five tasks per day with progressive hints. Work in your own Python editor. The tutor uses curated guidance and a copyable prompt. No API key is required. A future live model integration must use a server-side endpoint for credentials.

Use the notebook to create, edit, search, export, and delete observations or doubts. Save cheat sheets as bookmarks or print them. Assessments record scores and guide subsequent revision.

## Course mapping

The published chapter markers in [CodeWithHarry’s course description](https://www.youtube.com/watch?v=UrsmFxEIp5k) supply the video boundaries. The 30 daily titles, objectives, notes, exercises, assessments, and tutoring guidance are original learning companions. The mapping uses the description and chapter list, without transcript analysis. The final project ends at the published conclusion marker. Video access and playback telemetry depend on the viewer’s browser, network, and YouTube’s embed availability.

Change the video and per-day boundaries from **Video lessons → Edit video & times** or **Settings & backup**. Playback positions and watched ranges are specific to both video and lesson. Set new boundaries when switching to another course.

## Data and backup

LocalStorage stores the workspace under `python30.v1`. Storage is local to each browser origin. Use **Settings & backup → Download backup** before clearing browser data or moving devices. Import that JSON with **Restore backup**, then confirm replacement. Notebook exports are for reading or reuse. Full workspace backups support restoration.

## Checks and deployment

```sh
npm run lint
npm test
npm run build
npm run dev
```

For Vercel, import the repository, choose **Vite**, use `npm ci` for installation, `npm run build` as the build command, and `dist` as the output directory. No environment variables or database are required. A new deployment origin starts with a fresh workspace and can import an existing backup.

The source is organized by domain under `src/`. Course data lives in `course.ts`, progress calculations in `progress.ts`, video integration in `LessonPlayer.tsx`, and backup validation in `toolData.ts`.

With the development server running and Chrome installed, run `node tests/browser.mjs` to check the desktop and mobile workflows. Set `CHROME_BIN` to a Chromium-compatible executable and `APP_URL` to override the local server address.

Run `node tests/study-browser.mjs` for browser checks covering curriculum navigation, progressive hints, tutoring, bookmarks, and daily, weekly, and final assessments. Embedded video playback records actual study time and pauses the separate study timer when you enter the lesson page.
Run `PRODUCTION=1 node tests/browser.mjs` after building to run the same flow against the compiled application.
# python-learning-dashboard
