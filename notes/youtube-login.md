# YouTube login for We Engineer Analytics

We Engineer Analytics is the Google Cloud app behind the upload calendar and the channel's YouTube scripts.

## What happened (2026-12-23)

The calendar stopped refreshing because its YouTube login had expired. Google ends a login after 7 days while the app's publishing status is "Testing".

## What we changed

1. Added a [home page](https://mauriciolealmx.github.io/we-engineer/) and a [privacy policy](https://mauriciolealmx.github.io/we-engineer/privacy.html) in `docs/`, served by GitHub Pages (`main` branch, `/docs` folder). Google keeps **Publish app** greyed out until the app has both links.
2. In Google Cloud, under Google Auth Platform > Branding, filled in both links and added `mauriciolealmx.github.io` as an authorized domain.
3. Under Audience, clicked **Publish app**. The status is now "In production".
4. Signed in to YouTube again, after publishing. A login made in Testing still expires.
5. Refreshed the calendar, which loaded current data.

Google set no expiry on the new login. It is confirmed once it still works after 2026-12-30.

## Keep in mind

- Don't delete `docs/` or turn off GitHub Pages: the Google app links to those pages.
- Don't click **Back to testing**: the 7-day expiry would come back.
- Don't upload an app logo unless you want to go through Google's verification.
- If the app starts doing something new with YouTube data, update `docs/privacy.html`.

## If the login stops working

It can still end if the app's access is removed from the Google account, or if it goes unused for 6 months.

1. Check that Audience still says "In production".
2. Run `python3 auth.py listen` in one terminal and `python3 auth.py url` in another, from the folder with the YouTube scripts (they are not in this repo).
3. Open the link on the same computer and pick the We Engineer channel.
4. Google warns that it hasn't verified the app. That is expected for our own app, so continue.
5. Allow both permissions and wait for "Done. You can close this tab."
6. Refresh the calendar.
