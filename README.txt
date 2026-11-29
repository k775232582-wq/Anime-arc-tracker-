ANIME ARC TRACKER — VERSION 8
LISTS-FIRST HOME · FULL-SCREEN LISTS · DIRECT ARC NAVIGATION

WHAT CHANGED
- The home screen now opens on My Lists. The large Anime Library section has been removed from the visible dashboard.
- Add anime remains available from the My Lists header.
- The + button creates custom lists.
- Opening a list takes over the full screen and displays its cover collage and ranked anime poster grid.
- Tapping an anime poster or title inside a list opens that anime's Story Arcs screen directly.
- The Story Arcs screen includes a My Lists back button.
- Existing list rename, reorder, delete, grid/list view, and Add Titles controls remain available.
- Anime and arc photo galleries are unchanged.

UPDATE YOUR EXISTING GITHUB PAGES SITE (ANDROID)
1. In your current app, open Backup & Restore and download a full backup first.
2. Download this ZIP and extract it on your phone.
3. Open your GitHub repository in Chrome.
4. Replace the files in the repository with the files from the extracted anime_arc_tracker_pwa folder:
   index.html, styles.css, app.js, sw.js, manifest.webmanifest, icon.svg, README.txt.
5. Commit the changes to the main branch.
6. Wait for GitHub Pages to deploy, then reopen your website.
7. If the old screen remains, close the installed PWA/browser tab and reopen the website. The service worker cache has been versioned to v7.

DATA SAFETY
- The localStorage database key remains animeArcTracker.v1.
- The IndexedDB image database remains animeArcTrackerImages, store images.
- Existing anime, arcs, and gallery images should remain in the same browser profile on the same device.
- Keep the downloaded backup before updating. Clearing browser/site data or using another browser/device can remove access to locally stored data.

This is a Progressive Web App source package, not a signed Android APK.

VERSION 8 NAVIGATION
- The home screen shows only My Lists; the All/My Lists filter and Insights/Story arcs tabs are removed.
- Story arcs appear only after opening an anime from inside a list.
- Android/browser Back returns from story arcs to the open list, then from the list to My Lists home.

VERSION 11 FEATURES
- Watch time is displayed in full form (for example, 2h 40min).
- Removed the per-episode duration note from the dashboard.
- Favourite anime and favourite story arcs have a dedicated Favourites screen.
- Anime can be explicitly marked fully completed independently of individual arc completion.
- Existing anime, arc, list and image storage identifiers are preserved.


VERSION 13 UPDATE
- Currently Watching screen no longer displays the Favourites section.
- Add title button is on the Currently Watching screen.
- Movies use runtime and watched minutes instead of episode totals. Movie minutes count toward total watch time.
- Favourites can be ranked and reordered independently for anime and story arcs.
- App title and installed app name use ARCTRACKER.

VERSION 14 UPDATES
- Movies no longer show a Story arcs action in the title details dialog.
- Long-press a list or a title inside a list to reveal reorder controls.
- Removed custom list-cover upload/change controls; list covers are generated from member anime artwork.
- Added separate anime and story-arc rewatch counts. Rewatch starts a new progress pass while preserving the total watch count.


VERSION 19 — CHARCOAL ORANGE VISUAL UPDATE
- Updated the interface to a charcoal and orange colour palette.
- Switched the app typography to Plus Jakarta Sans.
- List cover collages now display no more than two anime/movie artworks.
- Removed the Personal label from list cards and list details.
- Story Arcs no longer displays the Choose anime selector; the selected title is retained internally.
- Favourite section headings are Favourite Anime and Favourite Story Arc. Favourite cards show artwork and ranking only, without title labels.
- List counts now distinguish Anime from Movies; mixed lists use Titles.
- Renamed the list detail action to Add Titles.
- Added subtle card entrance, hover, press and button feedback animations, with reduced-motion support.

UPDATE
Replace the existing site files with the files in this ZIP after exporting a backup. Keep the same browser profile and do not clear site data; the local database key and image database are unchanged.


V22 updates:
- Grid view displays anime posters without names; list view retains full anime names.
- Currently Watching section eyebrow is MY ANIME.
- Added a local profile panel with editable display name, username, and profile photo, plus completion, episode, and list stats.
- Profile data is stored locally with the tracker data; export a backup to preserve it.


VERSION 22 UPDATES
- Anime/movie collection pages now open in grid view by default; users can still switch to list view.
- Dashboard header now shows the saved profile photo in a circular avatar and the saved display name beside it.
- Profile photo and display name refresh automatically after saving profile changes.


V24 update:
- Moved the editable profile photo and display name into the right side of the MY WATCHING JOURNEY summary header.
- The profile button still opens the profile editor; saving a new name or photo refreshes this dashboard identity.
- The top bar now keeps the brand and backup action uncluttered.
