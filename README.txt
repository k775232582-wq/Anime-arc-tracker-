ANIME ARC TRACKER 2.0 - PHONE-FRIENDLY PWA

WHAT'S NEW
- Redesigned visual interface with anime poster cards.
- Add multiple photos to every anime's image gallery.
- Add multiple photos to every story arc's image gallery.
- Choose a cover photo for each anime and each arc.
- Photos are resized before saving and stored in browser IndexedDB.
- Full backup and restore now includes gallery photos.
- Existing anime and story arc records are preserved when updating this version.

PUBLISHING AN UPDATE
1. Replace index.html, styles.css, app.js and sw.js in the existing GitHub repository.
2. Commit the changes to the main branch.
3. Wait for GitHub Pages to deploy the update.
4. Reopen the website in Chrome and refresh. If the old version remains, close the installed app and reopen it after a short wait.

DATA
- Anime and arc records are stored in browser local storage.
- Gallery images are stored in browser IndexedDB on this device.
- Data does not automatically sync between devices.
- Use Backup & Restore regularly. The full backup includes gallery photos.

This is a Progressive Web App (PWA), not a compiled APK.


VERSION 5 LISTS
- Profile-style My Lists section appears directly below the anime library.
- List rows use artwork from included anime as a layered cover collage.
- All / My Lists filters and a compact create-list button.
- Expand a list to add or remove anime.
- Existing local data format and storage key are preserved.
- List visibility is shown as Personal; lists are stored locally and are not publicly shared.


VERSION 6 — PROFILE-STYLE CUSTOM LISTS
- My Lists is placed immediately after the anime library section on the dashboard.
- Create multiple custom lists from the + control.
- Open a list to see a profile-style detail page with a collage cover, owner label, title count, Add Titles action, and grid/list view toggle.
- Every anime in a list receives a numbered rank badge based on its position.
- Use the up/down controls to reorder anime and change their rank.
- Rename a list using the edit icon. Use the three-dot menu to move a list up/down or delete it.
- Existing anime, arcs, and galleries continue using the same local storage key and IndexedDB image store. Export a backup before replacing files.
