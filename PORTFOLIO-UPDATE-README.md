# Mohit Lovanshi — complete portfolio optimization

Apply these changed/new files to the existing `MohitLovanshi372/portfolio-mohit372` repository; this is NOT a standalone replacement repository. All other original files, including Three.js explorer code, project galleries, CSS and vendor libraries, must remain in the repository.

## Changes
- The supplied silent, 10-second 1280×720 video is the new homepage background (864,350 bytes). A small poster and non-blocking startup show the page first; play/pause, reduced-motion and off-screen pause are supported.
- Five project/profile images and the favicon were optimized from 9,199,379 bytes to 440,870 bytes (95.2% less). Original PNGs stay in the repository but the homepage uses the optimized versions.
- Deferred non-critical JS; removed a blocking preloader; native lazy-loaded images; fewer font variants. The 3D Solar System downloads Three.js only after a visitor opens it. Dark-mode background animation is capped at about 30 FPS and not allocated in light mode.
- GitHub public statistics load near the widget with a 15-minute local cache and public REST calls without a token. The exact annual contribution calendar and recent commit count may be unavailable; the widget links to the GitHub profile instead of inventing values. GitHub can rate-limit unauthenticated public requests.
- Admin access checks and content/tree requests now execute in parallel, with actionable timeout messages. Image uploads are automatically resized/compressed when suitable; the video and poster remain editable. Access tokens remain in memory only.
- The contact form opens a populated email draft because GitHub Pages cannot run PHP. It does not claim delivery until the user sends the message in their own email application.
- Optional Node backend no longer fabricates a missing annual calendar or falsely claims successful email delivery.

## Windows installation (fresh clone, no .git errors)
Save this ZIP in your Downloads folder, then open PowerShell and run:

```powershell
cd "$env:USERPROFILE\Downloads"
git clone https://github.com/MohitLovanshi372/portfolio-mohit372.git portfolio-mohit372-fast
Expand-Archive -Path ".\Mohit_Portfolio_Complete_Optimization.zip" -DestinationPath ".\portfolio-mohit372-fast" -Force
cd ".\portfolio-mohit372-fast"
git status
git add -A
git commit -m "Optimize portfolio loading and admin media"
git push origin main
```

If the clone directory already exists, choose a different folder name; do not delete the existing repository. Review the changed files before committing. If you prefer an existing cloned folder, use `git status` and ensure a clean working tree, then `git pull --ff-only origin main` before extracting there. Do not overwrite uncommitted edits. No force push is necessary.

## GitHub token for admin
Create a new fine-grained personal access token at https://github.com/settings/personal-access-tokens/new. Select the repository owner and only the portfolio repository. Set Repository permissions → Contents → Read and write. Choose an expiration date, generate, then sign in at the published project's /admin.html. Do not paste the token into source code, this ZIP, commits, or messages. If PowerShell asks for authentication, use the Git Credential Manager sign-in prompt.

## Validation and limits
All updated JS and Node server syntax checks passed, homepage/admin section and script balance and unique IDs were checked, new asset references were validated, H.264 video dimensions and absence of audio were verified, and the public GitHub stats normalizer was tested against mock API responses. A live browser performance measurement and real admin publish were not performed. GitHub integration returned 403 when attempting direct write; local push is required. The video will fall back to its poster on browser autoplay restrictions, data saver, or reduced motion. Existing unpublished edits must be merged manually rather than overwritten.
