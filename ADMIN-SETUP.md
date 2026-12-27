# Portfolio Studio — admin dashboard

Open `admin.html` from the published portfolio, or choose **Admin** in the homepage navigation.

## Sign in
1. Visit https://github.com/settings/personal-access-tokens/new and create a fine-grained personal access token.
2. Select only the repository `MohitLovanshi372/portfolio-mohit372`. Give it **Contents: Read and write** permission and choose an expiration.
3. Enter that token in the Admin Studio password field. The owner account is verified through GitHub. A read-only token cannot publish.
4. Use Log out when done. Tokens are held in JavaScript memory only, never saved to localStorage, sessionStorage, the source code, or any commit. Do not paste a token into an issue, chat, or any public file.

## Edit and publish
- Homepage: hero photo, heading, typed roles, and social links.
- About & skills: profile picture, biography, contact details, skill percentages and CV download.
- Resume: existing experience and education information.
- Projects: add/delete cards; change titles, dates, descriptions, categories, live and GitHub links, screenshot and technology stack.
- Galaxy projects: edit the nine existing planet project descriptions, links and technology labels; their 3D appearances remain unchanged.
- Contact & footer, navigation and metadata: editable text and links.
- Additional pages: portfolio/service details, privacy, terms, starter and 404.
- Upload PNG/JPG/WebP images (up to 5 MB each) or PDF CV files (up to 10 MB). Uploads are public repo assets under `assets/uploads/`; never upload confidential documents.
- The page editor changes the selected occurrence of content. Repeated text on different pages or sections is separately editable.
- Click **Save & publish** to create one Git commit containing edited pages and staged images/files. GitHub Pages may take a few minutes to display the updated website.
- If another commit changes the repository after sign-in, publishing is blocked to prevent overwriting it. Discard the draft and reload the current version.

The Admin Studio runs on static hosting; it authenticates directly with GitHub's API and does not require a database or a server-side password. The existing GitHub statistics widget and its server-side `GITHUB_TOKEN` are separate; it is not handled by this editor. Changes to repository sources, 3D physics/geometry, and other application code remain developer tasks.

## Applying this update to your existing repository
This update package contains six files only. It is not a separate complete portfolio.
1. Open your existing `portfolio-mohit372` Git folder. Check `git status` and save any uncommitted changes before proceeding.
2. Run `git pull --ff-only origin main`.
3. Extract the ZIP contents directly into the existing portfolio folder (preserve the `assets/css` and `assets/js` paths). Confirm replacement of `index.html` and `assets/js/galaxy-mode.js` only if they match the previous repository version.
4. Run:
   ```powershell
   git add index.html admin.html ADMIN-SETUP.md assets/css/portfolio-admin.css assets/js/portfolio-admin.js assets/js/galaxy-mode.js
   git commit -m "Add portfolio admin content manager"
   git push origin main
   ```
5. After GitHub Pages deploys the update, open the portfolio and click Admin. If the push requests sign-in, use Git Credential Manager's GitHub sign-in or an appropriately scoped token through the credential prompt, never in the Git remote URL.

The original homepage and About photos, portfolio cards and their styling remain unchanged until edited through the dashboard.
