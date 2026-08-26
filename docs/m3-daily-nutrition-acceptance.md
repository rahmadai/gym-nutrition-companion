# M3 Daily Nutrition acceptance checks

Run the app with a configured database and complete onboarding before checking the following at a narrow mobile viewport (about 390px) and a wider viewport (about 768px):

- Open `/food` and confirm the daily calories, protein, carbs, and fat values come from the daily report and show targets when available.
- Confirm the screen labels meal values, expenditure, and the open-day balance as estimates; a missing target shows the insufficient-data message and does not show an “on track” claim.
- Add one meal from `Take Photo`, review the returned estimate, and use `Add Meal`. Confirm the meal appears in history and daily/Home totals refresh.
- Add one meal with `Add Manually`. Edit a meal name/item value, save it, and confirm the meal card and daily/Home totals refresh.
- Delete a meal and confirm it disappears from history and totals refresh. Verify the browser confirmation appears before deletion.
- Use `Done` and confirm the day changes to `Done logging`; reopen the screen and verify the completed state persists.
- Open `/` and confirm the workout card remains the primary action, while calories/target, protein/target, estimated balance, and confirmed meals reflect the same report.
- From Home, exercise both photo and manual Add Meal actions and confirm the same refresh behavior.
- Simulate a failed report request and verify the error/retry state. Verify an empty day offers a clear first-meal action.
