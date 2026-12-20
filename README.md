# Md Ehtesham | Marvel fan edition

[View the portfolio](https://ehtesham-27.github.io/portfolio-marvel/) · [Try the six project demos](https://ehtesham-project-demos.stripedcrayon16.chatgpt.site/)

An independent comic-themed portfolio with draggable Three.js props, sound effects, an illustrated timeline, project screenshots and two downloadable resumes. The original portfolio is maintained separately.

## Development

Serve the repository root with a static HTTP server. GitHub Pages serves the main branch directly. The project demos are hosted separately.

Visitors can choose Marvel or Professional in the header. Each page load starts in Professional mode. Use Try Marvel to switch for the current visit.

After editing scene-source.js, professional-source.js or sounds.js, rebuild the checked-in WebGL module.

```sh
npm install --no-save --package-lock=false three@0.187.0 esbuild@0.28.2
npx esbuild scene-source.js --bundle --format=esm --minify --outfile=assets/scene.js
```

Outfit and Three.js license files are included under assets.
