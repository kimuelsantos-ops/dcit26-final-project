# Test Plan and Evidence: Taskify

Mark Result with **Pass/Fail** and put the screenshot filename in Evidence.

## A. UI Workflow (React)

| # | Test | Expected | Result | Evidence |
|---|---|---|---|---|
| U1 | Open the Dashboard | Loading indicator, then task list and progress bar | | |
| U2 | No data in DB | Empty state | | |
| U3 | Stop the server and refresh | Error message and "Try again" button | | |
| U4 | Create a Category on /categories | Appears in the list and category tabs | | |
| U5 | Add Task (valid) | Redirects to detail page with a success message | | |
| U6 | Add Habit (valid) | No status field; appears on the dashboard | | |
| U7 | Submit with a short title | Field error, no request sent | | |
| U8 | Check off a task | Marked Done, progress counter updates | | |
| U9 | Check off a habit | "Done today", progress updates | | |
| U10 | Change status (Pending, In Progress, Done) | Status and counter update | | |
| U11 | Edit task/habit | Saved, returns to detail page | | |
| U12 | Delete task | Confirmation dialog, removed from list | | |
| U13 | Category tab | Only that category is shown; category progress is accurate | | |
| U14 | Search, type, and status filters | Accurate results; "No results found" when empty | | |
| U15 | Delete non-empty category | Error message shown, category not deleted | | |
| U16 | Visit `/tasks/000000000000000000000000`, `/category/bad`, and `/xyz` | Not-found page | | |
| U17 | Mobile viewport (375px) | Menu works, no horizontal scroll, easy to tap | | |
| U18 | Signup, log in, profile edit, sign out | Private dashboard access and working account menu | | |

## B. API Tests (curl)

Replace `<CAT_ID>`, `<TASK_ID>`, and `<HABIT_ID>` with actual `_id` values from the responses.
Protected endpoints require the session cookie. Create an account and keep its cookie jar before running the tests:

```bash
API=http://localhost:5000/api
H="Content-Type: application/json"
C="--cookie taskify-cookies.txt --cookie-jar taskify-cookies.txt"

# Auth and access control
curl -i $API/tasks # 401 when not logged in
curl -i -X POST $API/auth/signup -H "$H" -d '{"name":"Test User","email":"test@example.com","password":"password123"}' -c taskify-cookies.txt # 201 + session cookie
curl -i $API/auth/me $C # 200, current account
curl -i -X PATCH $API/auth/me -H "$H" -d '{"name":"Updated User"}' $C # 200
curl -i -X POST $API/auth/logout $C # 204
curl -i $API/tasks $C # 401 after logout
curl -i -X POST $API/auth/login -H "$H" -d '{"email":"test@example.com","password":"password123"}' -c taskify-cookies.txt # 200

# Categories
curl -i -X POST $API/categories -H "$H" -d '{"name":"School","color":"#4f46e5"}' $C      # 201
curl -i -X POST $API/categories -H "$H" -d '{"name":"A","color":"red"}' $C              # 400
curl -i -X POST $API/categories -H "$H" -d '{"name":"School"}' $C                       # 400 (duplicate)
curl -i $API/categories $C                                                              # 200
curl -i $API/categories/000000000000000000000000 $C                                     # 404

# Tasks: create
curl -i -X POST $API/tasks -H "$H" -d '{"title":"Finish assignment","type":"task","category":"<CAT_ID>"}'   # 201
curl -i -X POST $API/tasks -H "$H" -d '{"title":"Read 20 minutes","type":"habit","category":"<CAT_ID>"}'    # 201 (habit)
curl -i -X POST $API/tasks -H "$H" -d '{"title":"x"}'                                                       # 400
curl -i -X POST $API/tasks -H "$H" -d '{"title":"Valid title","category":"000000000000000000000000"}'       # 400 (category not found)

# Tasks: read
curl -i $API/tasks                                           # 200
curl -i "$API/tasks?search=zzzzzz"                           # 200, []
curl -i "$API/tasks?category=<CAT_ID>&status=pending&date=2026-11-17"   # 200
curl -i $API/tasks/<TASK_ID>                                 # 200
curl -i $API/tasks/abc                                       # 400
curl -i $API/tasks/000000000000000000000000                  # 404

# Tasks: update
curl -i -X PUT $API/tasks/<TASK_ID> -H "$H" -d '{"title":"Finish assignment (updated)","type":"task","category":"<CAT_ID>","status":"in-progress"}'  # 200
curl -i -X PATCH $API/tasks/<TASK_ID> -H "$H" -d '{"status":"done"}'            # 200
curl -i -X PATCH $API/tasks/<TASK_ID> -H "$H" -d '{"status":"finished"}'        # 400
curl -i -X PATCH $API/tasks/000000000000000000000000 -H "$H" -d '{"status":"done"}'   # 404

# Habit logs and summary
curl -i -X PUT $API/habit-logs -H "$H" -d '{"task":"<HABIT_ID>","date":"2026-11-17","completed":true}'    # 200
curl -i -X PUT $API/habit-logs -H "$H" -d '{"task":"<TASK_ID>","date":"2026-11-17","completed":true}'     # 400 (not a habit)
curl -i "$API/habit-logs?task=<HABIT_ID>"                    # 200
curl -i "$API/summary?date=2026-11-17"                       # 200
curl -i "$API/summary"                                       # 400

# Delete
curl -i -X DELETE $API/categories/<CAT_ID>                   # 400 (not empty)
curl -i -X DELETE $API/tasks/<TASK_ID>                       # 200
curl -i -X DELETE $API/tasks/<TASK_ID>                       # 404

# Malformed JSON
curl -i -X POST $API/tasks -H "$H" -d '{bad'                 # 400, no stack trace
```

Append `$C` to every protected endpoint below.

| # | Operation | Case | Expected | Result | Evidence |
|---|---|---|---|---|---|
| A1 | POST /categories | valid | 201 | | |
| A2 | POST /categories | invalid or duplicate | 400 | | |
| A3 | POST /tasks | valid task and habit | 201 | | |
| A4 | POST /tasks | invalid | 400 + errors | | |
| A5 | GET /tasks | valid | 200 + array | | |
| A6 | GET /tasks?search=zzzzzz | empty result | 200 + [] | | |
| A7 | GET /tasks/:id | valid | 200 | | |
| A8 | GET /tasks/abc | invalid ID | 400 | | |
| A9 | GET /tasks/000...0 | missing | 404 | | |
| A10 | PUT /tasks/:id | valid | 200 | | |
| A11 | PATCH /tasks/:id | invalid status | 400 | | |
| A12 | PATCH /tasks/000...0 | missing | 404 | | |
| A13 | PUT /habit-logs | valid habit | 200 | | |
| A14 | PUT /habit-logs | not a habit | 400 | | |
| A15 | GET /summary | valid / missing date | 200 / 400 | | |
| A16 | DELETE /categories/:id | not empty | 400 | | |
| A17 | DELETE /tasks/:id | valid, then repeat | 200, 404 | | |
| A18 | Malformed JSON | invalid | 400, no stack trace | | |

## C. Persistence Check

1. Create a category, task, and habit; check off the habit.
2. Stop the server (Ctrl+C).
3. Start it again (`npm run dev`) and refresh the Dashboard.
4. Everything should still be there, including the habit check-off.

Result: ______  Evidence: ______

## D. Member Notes

| Member | What was tested | Observations / fixes |
|---|---|---|
| Johncel Solis | | |
| Josh Badilla | | |
| Kimuel Santos | | |
| Jann Kenneth Nolasco | | |
| Maricris Quiambao | | |
