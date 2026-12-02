# Deploy on Railway
1. Push this folder to GitHub (repo root = the folder with package.json).
2. Railway -> New Project -> Deploy from GitHub repo -> pick the repo.
3. Settings -> Networking -> Generate Domain.
4. Open the domain. /health must return {"ok":true}.
Node 22+ is required (set NODE_VERSION=22 under Variables if the build complains).
This build runs in local mode: accounts and posts live in each visitor's browser.
