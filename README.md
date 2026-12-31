# Suhas Lokeshappa — Engineering Workbench

[Visit the site](https://suhas-lokeshappa.github.io/)

Use Node 24 and pnpm 11.25.0. Pull main before editing, then run `pnpm install` and `pnpm dev`. Run `pnpm build` for static output in dist.

Edit the three featured entries in src/projects.json. They correspond in order to the controller, arm and scope. The notes, profile and GitHub handle are in src/pages/index.astro. Canvas demos live in src/main.js.

## Automatic publishing

Pushes to main deploy via Actions. Daily at 06:27 UTC, the Portfolio workflow checks public, nonempty original repositories. It excludes this site, the profile README and the featured V&V repository. New entries use the GitHub description or README excerpt. Edit src/repositories.json to refine text. Existing summaries stay unchanged. Removed or newly private repositories drop from the list on the next successful sync. Previously public data may persist in Git history.

[Run Portfolio](https://github.com/Suhas-Lokeshappa/suhas-lokeshappa.github.io/actions/workflows/pages.yml) on main with blank fields for an immediate sync. To add a resource, supply its title, public HTTPS URL and your recommendation. Inputs and workflow logs are public. Use only trusted public links. A failed link check, duplicate or failed build stops publication. The Resources section appears with its first entry. Check the Actions run summary for changes.

## Engineering Field Notes

GitHub Actions checks LinkedIn at 06:27 and 17:27 UTC using the LINKEDIN_TOKEN repository secret. Set LINKEDIN_MODE to preview for read-only checks or publish for imports. LINKEDIN_VERSION defaults to 202312. Renew the secret through LinkedIn OAuth when needed. The importer examines the last seven days of changelog events, selecting public original engineering posts by keyword. It excerpts sentences, copies supported images when provided and links to video posts. Test filters with node scripts/test-linkedin.mjs.

Each post has a single src/field-notes/ACTIVITY_ID.json matching the Munich example. Use the 19-digit activity ID as a string. Higher IDs appear first. Put new media in public/field-notes/ACTIVITY_ID/ and reference only the filename. Use a photos array (empty if needed), video true for video posts and optional clip for a local MP4. The source link is generated from the ID. The original Munich entry retains its existing photo folder and share link. Video links may require LinkedIn sign-in.

Test with node scripts/test-field-feed.mjs and pnpm build. Published notes are independent copies. Editing or deleting a LinkedIn post does not change the website.
