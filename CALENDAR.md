# RC Nouns · 2027 release

The public artifact is the 80 files listed in tools/public-files.json. It contains the eight existing artist PNGs and the artist kit in their original locations. No artist review service, draft-host URLs or private submission records are included. The submission page prepares an entry for the artist to send by DM to @RCNouns. Public reel updates are editorial in this build.

## Preview and release

- Run `python3 -B tools/test_calendar.py` with Python 3.11 or newer and system time zone data.
- Run `python3 -B tools/build_pages.py` from a clean checkout. It creates a fresh _site directory and verifies the film checksums. The GitHub version stores four films in lossless parts in media. The portable ZIP has full MP4s. Both produce the same site. Serve _site with `python3 -m http.server 8080 -d _site`.
- To edit approved listings, change calendar-data.js. Dates use Portland time, YYYY-MM-DD and optional 24-hour HH:MM. End dates include the last day. Only team listings get scope "rc". Do not publish undated programs or unapproved links.
- cast.js contains five 2D promo templates. Each includes a credit, file, pivot, angle, lens position and backdrop. The portrait and sparkle animate separately. They are not skeletal rigs. Use only approved public art and retain credits. Add new artwork to tools/public-files.json before building.
- Before launch, confirm access to the donation address on both networks, verify the contest deadlines, and test the submission handoff. Never place login secrets or wallet keys in this repository.
- Use the GitHub Pages **GitHub Actions** build source. Do not publish the Git branch directly. Merge the approved release to main, add repository variable RC_PAGES_ENABLED with the value true and run the Portland arts calendar and Pages workflow. That enables the scheduled rebuild at 14:41 UTC daily. The workflow is inactive without the variable and cannot deploy from the review branch. It publishes only the assembled artifact. Verify the domain in the owner account and configure RCNouns.com and HTTPS through Pages. Preserve email records during any DNS changes.

## City listings

Run `python3 -B tools/import_events.py` before building for fresh city events. The importer reads the public Calagator ICS and looks for structured event markup on Luma Portland, a local Meetup group, Portland Art Museum, SCRAP PDX, Travel Portland, Portland.gov and Eventbrite. The source table is in tools/import_events.py. This is bounded discovery, not comprehensive indexing. It does not log in, run remote scripts, use visitor data, bypass site restrictions, or expand recurrence rules. Check each provider's reuse terms before enabling scheduled updates. Skip or remove any source without permission.

Host restrictions, robots rules, a twelve-detail-page budget, request delays, local date checks, relevance filters, cancellation checks and duplicate removal apply. Sources that require API access, client-side rendering or redirects can return no matches. Review the Actions log and supplement with confirmed links in calendar-data.js. The ten editorial picks remain available independently. A fresh Actions job starts from the checked-in city-events.json, not the last deployed artifact. Generated changes are limited to the deployed build and do not modify the repository.

The starter calendar includes no scheduled RC Nouns workshops. The grants, artist dues and enrichment programs begin in 2028.
