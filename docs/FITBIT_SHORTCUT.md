# Fitbit sync (iPhone Shortcut)

Your Fitbit Air data goes Google Health app -> Apple Health -> an iPhone Shortcut -> your dashboard. The shortcut uses a private link, so there is nothing secret inside it. Get the link in the app: **Menu > Fitbit sync > Copy link**.

Optional values: active energy, resting heart rate and weight. Steps and sleep are the main ones. Leave out any you do not build.

0. **Once, in the Google Health app.** Tap your **profile icon → Partner apps → Apple Health**. Turn on **Steps, Sleep, Heart rate (Resting), Active energy, Workouts, Weight**, then tap **Allow**.
1. **Make the shortcut.** On your iPhone open **Shortcuts**, tap **+**, and name it **Send health to dashboard**. Add these actions in order.
2. **Steps.** **Find Health Samples**: Type **Steps**, Start Date **is in the last 1 day**. Then **Calculate Statistics**: **Sum**.
3. **Active energy (optional).** **Find Health Samples**: Type **Active Energy**, Start Date is in the last 1 day. Then **Calculate Statistics**: **Sum**.
4. **Sleep.** **Find Health Samples**: Type **Sleep Analysis**, End Date **is today**, Value **is Asleep**. Then **Calculate Statistics**: **Sum** of **Duration** in minutes. If it offers no Duration, add **Get Details of Health Samples → Duration** (minutes) first.
5. **Resting heart rate (optional).** **Find Health Samples**: Type **Resting Heart Rate**, Sort by **Start Date**, **Latest First**, Limit **1**.
6. **Weight (optional).** **Find Health Samples**: Type **Weight**, Sort by Start Date, Latest First, Limit 1.
7. **Yesterday’s date.** **Adjust Date**: Current Date, subtract **1 day**. Then **Format Date**: Date Format **Custom**, **yyyy-MM-dd**.
8. **Send it.** **Get Contents of URL**: paste your link. Tap **Show More**: Method **POST**, Request Body **JSON**. Add a field for each name below and tap the matching result: **date** (the formatted date), **steps**, **sleepMin**, **activeKcal**, **restHR**, **weight**. Leave out any you did not build.
9. **Run it every morning.** In Shortcuts open the **Automation** tab → **New Automation → Time of Day**: **9:30 AM**, **Daily** → Next → **Add Action → Run Shortcut** → **Send health to dashboard** → Next. Choose **Run Immediately** and turn **Notify When Run** off if it is offered. Tap **Done**.

Shortcuts cannot always say “yesterday” exactly, so the steps use “in the last 1 day” and the date field is set to yesterday. Run the shortcut once by hand to test it: this page then shows the time of the last sync. A weight you typed yourself is never replaced. A run before you wake sends sleep as 0, which the dashboard ignores, and the morning run files the night under the date it started.

**Rules the dashboard applies:** dates must be within the last 14 days and not in the future. Steps and sleep from your phone always replace the day's value. A weight you typed yourself is never replaced. Workouts (optional) become activities tagged Fitbit and are never added twice. To stop the sync, choose **Make a new link** in the app.
