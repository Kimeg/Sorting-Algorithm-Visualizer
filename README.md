# Sorting Algorithm Visualizer

An interactive, browser-based sorting algorithm visualizer. Choose an algorithm, change the visual style, and watch comparisons, swaps, and writes happen in real time.

![alt](odd_even_sort.gif)

![alt](optimized_cocktail_shaker_sort.gif)

![alt](optimized_dual_pivot_quick_sort.gif)

![alt](rotate_merge_sort.gif)

![alt](shell_sort.gif)

## Features

- **Large algorithm collection** organized by category:
  - Exchange sorts
  - Selection sorts
  - Insertion sorts
  - Merge sorts
  - Distribution sorts
  - Hybrid sorts
  - Impractical / novelty sorts
- **Multiple visual forms:** bars, circles, squares, diamonds, triangles, stars, and hexagons.
- **Color palettes:** classic, rainbow, viridis, plasma, ocean, fire, sunset, pastel, and grayscale.
- **Themes:** system, light, dark, midnight, nord, dracula, solarized, forest, terminal, and peach.
- **Playback controls:** start/stop, pause/resume, shuffle, and adjustable speed.
- **Live metrics:** comparison and write counts.
- **Optional sound:** waveform selection, volume control, and mute.
- **Algorithm notes:** short explanations and application examples for supported algorithms.
- **Responsive canvas rendering** with high-DPI display support.

## Getting started

No build step, package manager, server, or third-party dependency is required.

1. Clone or download this repository.
2. Open `index.html` in a modern browser.
3. Select an algorithm and adjust the controls.
4. Press **Start** to watch the sort.

For local development, you can also serve the folder with any static file server:

```bash
python -m http.server 8000
```

Then visit <http://localhost:8000>.

## Project structure

```text
sorting-visualizer/
├── index.html    # Page structure and controls
├── styles.css    # Layout, themes, and visual styling
├── script.js     # Algorithm implementations, animation, drawing, and audio
└── README.md     # Project documentation
```

## How it works

The visualizer separates sorting from animation:

1. The selected algorithm runs against a working copy of the shuffled values.
2. Comparisons, swaps, writes, and completed positions are recorded in an operation log.
3. The animation loop replays that log onto the displayed array.
4. The canvas renderer draws the current state and highlights active or completed positions.

This record-then-replay design makes it possible to run an algorithm to completion before animating it at a user-controlled speed.

## Controls

| Control | Description |
|---|---|
| Algorithm | Select a sorting algorithm from its category |
| Shape | Choose how each array value is drawn |
| Colors | Choose a value-based color palette |
| Theme | Change the interface color theme |
| Sound | Select an oscillator waveform or turn sound off |
| Volume / mute | Adjust or silence comparison and write tones |
| Count | Change the number of values |
| Speed | Change the number of recorded operations replayed per animation frame |
| Shuffle | Generate a new randomized array |
| Pause | Pause or resume the current animation |
| Start / Stop | Build and play the selected algorithm's operation sequence, or stop playback |
| ? | Show or hide information about the selected algorithm |

## Notes and limitations

- Some algorithms are intentionally inefficient or are included for educational and entertainment purposes. The visualizer limits their maximum input size to reduce the risk of excessively long runs.
- The operation log has a fixed capacity. If an algorithm reaches that capacity, the visualizer completes the remaining positions using a numeric sort as a safety fallback so playback can finish.
- The operation count is an animation-oriented measure; it is not necessarily identical to the number of primitive operations used by a textbook implementation.
- Sound requires a browser that supports the Web Audio API. Browsers generally require a user interaction before audio can play.
- This project runs entirely in the browser. It does not send array data or usage information to a server.

## Development

The project uses plain HTML, CSS, and JavaScript:

- Keep document structure and controls in `index.html`.
- Keep theme variables and presentation rules in `styles.css`.
- Keep algorithms and application behavior in `script.js`.

There are no external runtime dependencies and no compilation step.

## License

No license has been specified. Add a `LICENSE` file before distributing or reusing this project if you want to grant others explicit usage rights.
