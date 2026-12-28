# Ashwani Gupta — Portfolio

A simple static portfolio site built from my resume. It uses plain HTML, CSS and a little JS, with no framework and no build step.

```
index.html      page content (all sections)
css/style.css   styles, light/dark themes, responsive layout
js/main.js      theme toggle, mobile menu, active-section highlight
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Placeholders to fill in

Search `index.html` for `PLACEHOLDER`:

- **Profile photo:** `assets/profile.jpg` (a 480px square crop). Replace that file to change the photo.
- **Project links:** each project card has a "Link: add if available" tag.
- **Phone number:** it's on the resume but left off the public site on purpose. Uncomment it in the Contact section if you want it shown.
- **GitHub or other links:** add them in the Contact section.

## Host for free on GitHub Pages

1. Push this folder to a GitHub repo. The files (`index.html` etc.) must be at the repo root.
   - To get the URL `https://<username>.github.io/`, name the repo `<username>.github.io`.
   - Any other name serves at `https://<username>.github.io/<repo>/`.
2. On GitHub, open the repo's **Settings → Pages → Build and deployment**, set **Source** to "Deploy from a branch", then choose `main` and `/ (root)`. Save.
3. Wait a minute or two, then open the URL GitHub shows on that page.

For this repo the site will be at https://ashwanigupta1993.github.io/portfolio/ once Pages is on.

Every push to `main` updates the site. Netlify and Cloudflare Pages also work for free: drag and drop the folder, or connect the repo, with no build command.

## Icons

Tool and brand icons are combined in `assets/icons.svg` (one request). `--i:N` on an element picks the Nth icon, starting at 0 in the order they appear in that file. The single files in `assets/icons/` are the originals and are not loaded by the pages. When adding an icon, place it 30 units after the last one and update the file width and the icon count in the three mask rules in `css/style.css`.
