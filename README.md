# Suhas Lokeshappa — Engineering Workbench

[Visit the site](https://suhas-lokeshappa.github.io/)

Use Node 24 and pnpm 11.25.0. Pull main before editing, then run `pnpm install` and `pnpm dev`. Run `pnpm build` for static output in dist.

Edit the three featured entries in src/projects.json. They correspond in order to the controller, arm and scope. The notes, profile and GitHub handle are in src/pages/index.astro. Canvas demos live in src/main.js.

## Automatic publishing

Pushes to main deploy via Actions. Daily at 06:27 UTC, the Portfolio workflow checks public, nonempty original repositories. It excludes this site, the profile README and the featured V&V repository. New entries use the GitHub description or README excerpt. Edit src/repositories.json to refine text. Existing summaries stay unchanged. Removed or newly private repositories drop from the list on the next successful sync. Previously public data may persist in Git history.

[Run Portfolio](https://github.com/Suhas-Lokeshappa/suhas-lokeshappa.github.io/actions/workflows/pages.yml) on main with blank fields for an immediate sync. To add a resource, supply its title, public HTTPS URL and your recommendation. Inputs and workflow logs are public. Use only trusted public links. A failed link check, duplicate or failed build stops publication. The Resources section appears with its first entry. Check the Actions run summary for changes.
