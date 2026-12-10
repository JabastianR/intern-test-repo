# Study Planner

A clean, responsive study planner built with plain HTML, CSS and JavaScript. No backend, no frameworks, no paid APIs. Your data stays in your browser.

## Features

- Add subjects with a color, and delete them (their tasks are removed too, after a confirmation)
- Create daily study tasks with a subject and a date
- Mark tasks as completed or pending with a checkbox
- Delete tasks
- Live counters for total, pending and completed tasks, plus a progress bar
- Filter by **Today / All days** and by **All / Pending / Completed**
- Tasks from past days that are still pending are marked **Overdue**
- Everything is saved in `localStorage`, so it survives page refreshes and browser restarts
- Responsive layout for phones, tablets and desktops

## Project structure

```
study-planner/
├── index.html   # page structure
├── style.css    # styling and responsive layout
├── script.js    # app logic and localStorage persistence
└── README.md
```

## How to run

1. Unzip the project folder.
2. Open `index.html` in any modern browser (double-click it).

That's it. No installation or server is needed.

Optional: serve it locally instead.

```bash
cd study-planner
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How to use

1. Type a subject name, pick a color and click **Add subject**.
2. Enter a task, choose its subject and date, then click **Add task**.
3. Tick the checkbox to complete a task; click the × button to delete it.
4. Use the filters above the list to focus on today or on pending work.

## Notes on data

Data is stored under the key `studyPlanner.v1` in your browser's `localStorage`. It is specific to the browser and device you use, and clearing site data will erase it. To reset the app, clear that key in your browser's developer tools (Application → Local Storage).

## Browser support

Any current version of Chrome, Edge, Firefox or Safari.
