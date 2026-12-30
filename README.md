# Forma

[Desktop](docs/desktop.webp) · [Mobile](docs/mobile.webp) · [Photo solve](docs/photo.webp)

A browser-based scientific calculator with photo input, equation solving, graphing and unit conversion.

## Run locally

Use Node.js 26.x and npm. Run `npm ci`, then `npm start`. Run `npm test -- --watchAll=false --runInBand` for tests and `npm run build` for the static distribution. Deploy the entire `build` directory over HTTPS, including `local-ocr`. The start and build scripts prepare the Tesseract worker, WebAssembly runtime and English data from locked npm packages. No API key is required.

## Offline use

Visit the production site over HTTPS (or localhost) once while online. Wait for **Offline ready** before closing the tab. Reopen the same address in that browser to use the calculator, equations, graphing and converter offline.

**Photo solve** is optional. Opening the site or the Photo solve tab does not download the reader. Select **Download photo reader** (up to 7 MB) while online to enable it. Wait for the Camera and Upload image buttons before disconnecting. The reader cache survives app updates when its files are unchanged.

The production build generates a service worker from the hashed asset manifest. It stores only the app shell, scripts, styles, icon and OCR assets. It does not cache photos or arbitrary requests. Close all tabs of the previous release to activate an update. Browser storage eviction, private browsing or clearing site data can remove the cache. Development mode does not register a service worker.

To test, serve the production build with `python -m http.server 8080 -d build`, wait for the ready indicator, close the tab, stop the server and reopen the same URL. Check the calculator, equations, graph, converter and, if you downloaded the reader, scan an image you have not used before.

## Using the tools

- **Calculator** supports keyboard input, pasting, memory keys, degree and radian modes, inverse functions via 2nd, and live results. Enter evaluates, Escape clears, P enters π, and % divides the displayed result by 100. Typed expressions use ^ for powers and * for multiplication. The expression parser uses JavaScript floating-point arithmetic, with results formatted to 15 significant figures.
- **Photo solve** accepts a camera image on supported mobile browsers, an upload, or a dropped image. Use a clear printed line on a light background. Drag to crop and scan, review the recognized characters, then solve. The English OCR model can confuse x and ×, signs, and exponents. Enter powers with ^ and rewrite stacked fractions with parentheses and /. Handwriting and multi-line layouts are unreliable.
- **Equations** solves real linear and quadratic equations in x. Try `2(x + 3) = x + 10` or `x^2 - 5x + 6 = 0`. Expressions with variable denominators and higher-degree terms are outside this solver.
- **Graph** plots a sampled function of x. Zoom and move the slider to inspect points. Sampling can miss narrow features or discontinuities.
- **Convert** covers length, mass, temperature, speed, area, volume, time and data. Use the arrows to swap units.

Images are processed locally. The photo reader uses the same site’s cached Tesseract.js assets. The app keeps the last 50 submitted calculations (including solved scan text), theme and angle preferences in local storage. Use History to clear saved calculations. Memory keys last for the current session.
