# Deployment

Run `npm run build`. The `dist/index.html` file can be distributed directly, or uploaded to a static host. Nothing needs to be installed at runtime. Distribute the corresponding source and preserve the license and notices; see the GNU AGPL v3, including section 13 for modified network-accessible versions.

To use GitHub Pages, select **Settings → Pages → Build and deployment → GitHub Actions**, then run the **Deploy Pages** workflow. It runs the deterministic tests before uploading the static build. Pages availability depends on your repository visibility and GitHub plan.

Use a normal HTTP origin for reliable storage. Browser policies can block `file://` and localhost access. A deployment on a different origin does not automatically inherit existing saved progress.

## Browser persistence check

The default browser test uses a fresh in-memory document. To verify actual storage across reloads, run `python -m http.server 8000 --directory dist` in one terminal and then `RC_TEST_URL=http://localhost:8000 npm run test:browser` in another. This requires an unrestricted browser with access to localhost. Set `RC_SCREENSHOT=preview.png` to capture a gameplay screenshot.
