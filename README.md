# TableForAll (Table For All Amplify)

**A community meal coordination app** that helps organizers describe what a gathering needs, lets food partners offer servings, and makes uncovered needs visible.

Competition category: `#social-good`

## Demo status

This repository contains the React app, Amplify Gen 3 configuration, email/password sign-in setup, and the first Postgres migration. The app is designed to use a shared Amplify backend when the build provides its URL and publishable key; without them, it falls back to browser-local demo data.

**Live preview:** [TableForAll on AWS Amplify](https://preview-xjsa--tableforall.amplify.app) · environment `preview` · deployment `o3wqpo4h1f`.

The deployment succeeded, the backend reports `READY`, the migration was applied, and Amplify's deploy command reported HTTP 200 for the preview URL and backend health endpoint. The CLI could not run its database security lint because Docker Desktop is installed but not running, and no local PostgreSQL client is available. The migration explicitly enables RLS and defines grants and policies, but the automated lint is still outstanding.

Sample dashboard entries are illustrative and marked as examples. They do not represent real organizations or verified food providers. TableForAll does not certify food safety, dietary compliance, or allergen handling; organizers must confirm menu details directly with providers.

## Run locally

Requirements: Node.js 22.12+ and npm 10+.

```sh
npm install
npm run dev
```

Create a production build with `npm run build`; preview it with `npm run preview`.

## App workflow

1. Search or filter meal requests.
2. Open a request to see total servings and need-by-need coverage.
3. Sign in, then offer servings for selected food or access needs.
4. Create a request with a date, location, serving target, and priority need.
5. When no Amplify backend is configured, changes stay in this browser. With Amplify configured, requests and offers are shared through Postgres, email sign-in, and row-level security.

## AWS Amplify setup

- AWS Agent Toolkit `aws-amplify` skill v3 is installed and was used for this project. Installation evidence is in [`evidence/agent-toolkit-install.txt`](evidence/agent-toolkit-install.txt).
- `amplify.jsonc` configures a static Vite build, SPA fallback, email/password sign-in, and a 1-BCU maximum backend capacity for the Amplify Basic plan.
- `migrations/` defines public meal requests and partner offers. Public visitors can read public meal details; only signed-in users can post. Organizers can update/delete their requests, and partners can update/delete their own offers.
- `aws amplifygen3 local init --type fullstack` has generated the backend client packages. Run `aws amplifygen3 local run` when Docker Desktop is running to apply and check the migration locally.
- `aws amplifygen3 app get --app tableforall` confirmed no existing app with this name before deployment; the `tableforall` app and backend were created by the first preview deployment.
- Preview deployment evidence is in [`evidence/preview-deployment.txt`](evidence/preview-deployment.txt). The app is not connected to GitHub yet.
- The 500+ word Builder Center article is drafted in [`submission/article-draft.md`](submission/article-draft.md); the under-three-minute demo outline and required description are in [`submission/demo-video-script.md`](submission/demo-video-script.md).

## Competition submission checklist

- [x] AWS Agent Toolkit with `aws-amplify` skill installed and used; evidence saved in the repository.
- [x] Public preview app deployed on AWS Amplify and reachable.
- [ ] Public GitHub repository with this README and an OSI-approved license.
- [ ] Public demo video under three minutes, with a verbal competition mention and `#AWSAmplifyCompetition` at the start of its description.
- [ ] 500+ word AWS Builder Center article covering the required build, impact, insight, community resource, lessons, running cost, category, and links.
- [ ] Builder Center category tag: `#social-good`.

## Cost

The AWS Amplify Basic plan is $0 within its listed allowances, and `amplify.jsonc` caps this app's backend at 1 BCU. The preview has just been deployed; confirm actual account usage and the plan allowance before publishing the final cost figure. Other AWS services used by the account can bill separately.
