# Suhas Lokeshappa — Engineering Workbench

[Visit the site](https://suhas-lokeshappa.github.io/)

Use Node 24 and pnpm 11.25.0. Pull main before editing, then run `pnpm install` and `pnpm dev`. Run `pnpm build` for static output in dist.

Edit the three featured entries in src/projects.json. They correspond in order to the controller, arm and scope. The notes, profile and GitHub handle are in src/pages/index.astro. Canvas demos live in src/main.js.

## Automatic publishing

Pushes to main deploy via Actions. At 06:27 and 17:27 UTC the Portfolio workflow refreshes public nonempty original projects, including the featured framework. It excludes the site, profile README and forks. Descriptions, README status headings, public releases, closed milestones and default-branch commit counts are regenerated from GitHub. The homepage shows one linked engineering update per project. It checks skyguard, embedded-vv-framework and a public repository with thesis in its name as a separate word, a master's thesis description or the masters-thesis topic. The rules in scripts/highlights.mjs select technical milestones, stable releases and substantive pull requests merged to the default branch. Routine commits, drafts and maintenance are excluded. Test with node scripts/test-highlights.mjs. Previously public data may persist in Git history.

[Run Portfolio](https://github.com/Suhas-Lokeshappa/suhas-lokeshappa.github.io/actions/workflows/pages.yml) on main with blank fields for an immediate sync. To add a resource, supply its title, public HTTPS URL and your recommendation. Inputs and workflow logs are public. Use only trusted public links. A failed link check, duplicate or failed build stops publication. The Resources section appears with its first entry. Check the Actions run summary for changes.

## Engineering Field Notes

GitHub Actions checks LinkedIn at 06:27 and 17:27 UTC using the LINKEDIN_TOKEN repository secret. Set LINKEDIN_MODE to preview for read-only checks or publish for imports. LINKEDIN_VERSION defaults to 202312. Renew the secret through LinkedIn OAuth when needed. The importer examines the last seven days of changelog events, selecting public original engineering posts by keyword. Only original public engineering posts with usable LinkedIn photo URLs qualify. Up to six JPEG or PNG images are re-encoded without metadata. Missing media URLs, text-only posts, video and reshares are skipped. The Munich gallery stays featured. New posts appear in the Lab. Test filters with node scripts/test-linkedin.mjs.

Each post has a single src/field-notes/ACTIVITY_ID.json matching the Munich example. Use the 19-digit activity ID as a string. Higher IDs appear first. Put new media in public/field-notes/ACTIVITY_ID/ and reference only the filename. Use a photos array (empty if needed), video true for video posts and optional clip for a local MP4. The source link is generated from the ID. The original Munich entry retains its existing photo folder and share link. Video links may require LinkedIn sign-in.

Test with node scripts/test-field-feed.mjs and pnpm build. Published notes are independent copies. Editing or deleting a LinkedIn post does not change the website.

## Cloud monitoring

Profile check runs at 08:14 and 19:14 UTC. LinkedIn profile visibility is unavailable. The owner authorized automatic publication of job titles, employers, employment months, certification names, issuers and issue months, including entries hidden on LinkedIn. Existing skills, education, language and project records are retained as a snapshot and no longer requested from LinkedIn. The importer excludes private descriptions, collaborators, grades, student identifiers and contact fields. LinkedIn profile visibility is unavailable for these records too. The importer skips unsafe labels and stops on unrecognized dates or failed snapshots. Successful changes trigger Pages deployment. Previous versions remain in Git history. The case studies and separate IREB entry are editorial content. Test with node scripts/test-profile.mjs.

Portfolio health checks after each workflow and daily for failures, missed checks (36 hours) and the 14-day token renewal window. Alerts use public GitHub issues assigned to the repository owner and close on recovery. Set LINKEDIN_EXPIRES_AT to the new UTC ISO timestamp whenever replacing LINKEDIN_TOKEN. GitHub notification preferences determine email delivery. A disabled Actions service cannot monitor itself.

## Public résumé

The profile workflow regenerates the PDF before checking for changes. The Pages workflow also rebuilds it on every deployment. Both use src/career.mjs for the approved experience and certification fields plus the existing IREB fallback. src/professional.mjs supplies both outputs with grouped LinkedIn skills and existing résumé tools, primary programming languages from public GitHub projects, public project summaries, LinkedIn engineering project titles, university education and spoken languages. Public GitHub projects are deduplicated against LinkedIn by normalized title. The introduction, work highlights, smart-glasses caption and profile links remain curated. The conflicting RWU degree labels are displayed as Master’s studies. Both workflows save the refreshed PDF. Additional pages are created if needed. Automatic imports never read the original private résumé.

To regenerate locally, install the Python 3.12 packages in .github/actions/resume/action.yml and run `node scripts/resume.mjs | python3 scripts/resume.py` from the repository root. Generation fails if expected fields cannot be extracted or unexpected links are found. Check the rendered layout when changing the template.
