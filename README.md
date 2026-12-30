# Forma

[Desktop](docs/desktop.webp) · [Mobile](docs/mobile.webp) · [Photo solve](docs/photo.webp)

A browser-based scientific calculator with photo input, equation solving, graphing and unit conversion.

## Run locally

Use Node.js 26.x and npm. Run `npm ci`, then `npm start`. Run `npm test -- --watchAll=false --runInBand` for tests and `npm run build` for the static distribution. Deploy the entire `build` directory over HTTPS, including `local-ocr`. The start and build scripts prepare the Tesseract worker, WebAssembly runtime and English data from locked npm packages. No API key is required.

## Using the tools

- **Calculator** supports keyboard input, pasting, memory keys, degree and radian modes, inverse functions via 2nd, and live results. Enter evaluates, Escape clears, P enters π, and % divides the displayed result by 100. Typed expressions use ^ for powers and * for multiplication. The expression parser uses JavaScript floating-point arithmetic, with results formatted to 15 significant figures.
- **Photo solve** accepts a camera image on supported mobile browsers, an upload, or a dropped image. Use a clear printed line on a light background. Drag to crop and scan, review the recognized characters, then solve. The English OCR model can confuse x and ×, signs, and exponents. Enter powers with ^ and rewrite stacked fractions with parentheses and /. Handwriting and multi-line layouts are unreliable.
- **Equations** solves real linear and quadratic equations in x. Try `2(x + 3) = x + 10` or `x^2 - 5x + 6 = 0`. Expressions with variable denominators and higher-degree terms are outside this solver.
- **Graph** plots a sampled function of x. Zoom and move the slider to inspect points. Sampling can miss narrow features or discontinuities.
- **Convert** covers length, mass, temperature, speed, area, volume, time and data. Use the arrows to swap units.

Images are processed locally. Scans load Tesseract.js and its assets from the same site on demand. The app keeps the last 50 submitted calculations (including solved scan text), theme and angle preferences in local storage. Use History to clear saved calculations. Memory keys last for the current session.
