# aac4me Sync: setup (about 5 minutes, one time)

This keeps your **Stories & lessons** and your **saved boards** (Board library → My shelf) the same on your phone, computer and any other device. They are saved in a Google Sheet in **your** Drive.

## What gets saved where
- **Google Sheet "aac4me Sync"**: each story, lesson, activity and routine (every version, its board, extra buttons and lines), and each board you saved to My shelf. One tab for each: **Plans** and **Boards**.
- **Drive folder "aac4me Recordings"**: recorded voices (on lines and on buttons), as audio files. The folder is private. The site can only get a recording back with your sync word.
- **Never sent**: your own photos on buttons (My photo). They stay only on the device where you added them, and they stay on that button there even when a newer copy comes in from another device. On other devices that button shows its word without the photo.

## Steps
1. **Make the script.** Go to [script.new](https://script.new) while signed in to the Google account you want to keep everything in. Name the project `aac4me Sync`.
2. **Paste the code.** Replace everything in `Code.gs` with [Code.gs](Code.gs). Click **Save**.
3. **Run setup once.** Choose `setup` in the function menu at the top and press **Run**. Google asks for permission:
   - **Review permissions** → pick your account → "Google hasn't verified this app" → **Advanced → Go to aac4me Sync** → **Allow**.
   - Open the **Execution log** at the bottom. Copy **Your sync word**. (Run `showSyncWord` any time to see it again.)
4. **Deploy.** Click **Deploy → New deployment** → gear icon → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**. The site needs this to reach the script; the sync word keeps everyone else out.
   - Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
5. **Connect each device.** In aac4me press **Sync** at the top, paste the Web app URL and the sync word, then press **Save and sync now**. Do this once on each phone, tablet or computer.

## When it's working
- The button at the top says **Synced** and the time, for example `Synced 6:52 PM`.
- Your Google Sheet has a **Plans** tab and a **Boards** tab with one row for each thing you made.

## Using it
- Changes go to the sheet a few seconds after you make them. Newer copies come in when you open aac4me or come back to it.
- A plan or saved board you delete on one device is deleted on the others.
- Keep the sync word private, the same as a password.

## Changing the code later
Use **Deploy → Manage deployments → Edit → Version: New version → Deploy** so the link stays the same.
