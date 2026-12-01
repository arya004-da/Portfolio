# Arya P V — Friendly 3D Data Lab

A dark-first, responsive portfolio for an early-career Data Analyst and Python Developer, with a light-theme toggle. It uses plain HTML, CSS, and vanilla JavaScript with CDN libraries—no bundler, npm, or build step.

## Project structure

```text
portfolio/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── script.js
│   └── scene3d.js
└── README.md
```

## Run in VS Code

1. Open the `portfolio` folder in VS Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and select **Open with Live Server**.

The page also works by opening `index.html` directly in a modern browser. Internet access is needed for Three.js, GSAP, Chart.js, Lucide, and Google Fonts. The page's own stylesheet, scripts, and resume link use relative paths.

## Edit these first

Search `index.html`, `css/style.css`, and both JavaScript files for `EDIT:` comments:

- Confirm your name, location, bio, education, and course details.
- Add your resume PDF to the `portfolio` folder and update its filename in the hero link.
- Replace every sample project, metric, tool tag, GitHub/demo URL, and chart value with real work you completed. Remove claims that are not verified.
- Replace the example email, LinkedIn, GitHub, and Kaggle links with the profiles you want to share.
- Update the self-assessed skill levels and chart ratings to match your current confidence.
- Check the sample counters and timeline. Certification examples are not claims of credentials.
- Change the pastel palette in `css/style.css` under `:root` and adjust animation speeds in `js/script.js` or `js/scene3d.js`.
- The site starts in dark mode; use the sun/moon button to switch themes. Your choice is saved in `localStorage`.

The contact form performs browser validation and opens a prefilled email draft. It does not send or store information; a backend or form service is needed for direct submissions.

## 3D scene and performance

`js/scene3d.js` builds the laptop, chart texture, floating data objects, confetti, and contact envelope from Three.js geometry. Three.js is dynamically loaded only on devices that support the animated scene; touch, reduced-motion, low-power, and no-WebGL users get the inline illustration without downloading it. The main canvas pauses its render loop when it is off-screen and caps pixel density at 2. There are no external model files.

To try a custom `.glb` later:

1. Put your model inside the project, for example `portfolio/assets/my-laptop.glb`.
2. In `js/scene3d.js`, find the commented `GLTFLoader` example near the end.
3. Replace or supplement the procedural model with `new GLTFLoader().load("../assets/my-laptop.glb", ...)`.
4. Dynamically import the matching `GLTFLoader` in `js/scene3d.js`, then adjust model scale, position, camera framing, and click targets to fit that asset.

The current module imports `GLTFLoader` from the Three.js CDN and the import map in `index.html` maps the `three` module name. Keep the loader and core Three.js versions aligned.

## Free hosting

### GitHub Pages

1. Push the `portfolio` directory to a GitHub repository.
2. To publish from the repository root, copy `index.html`, `css/`, and `js/` into the root; alternatively choose a supported `/docs` publish folder and place the site files there.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select the branch and folder, and save.
5. Open the published URL shown in Pages settings.

### Netlify

1. Sign in to Netlify and choose **Add new site → Deploy manually**.
2. Drag the `portfolio` directory into the deploy area.
3. Netlify publishes the static site and provides a free URL.

You can also connect the GitHub repository and set Netlify's publish directory to `portfolio` (or `.` if the site files are at the repository root). Leave the build command empty.
