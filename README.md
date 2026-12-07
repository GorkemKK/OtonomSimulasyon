# OtonomSimulasyon

Desktop autonomous driving simulation built with Electron, feedforward neural networks, and genetic algorithms, featuring real-time AI traffic and an interactive road network editor.

**Live Web Demo:** https://gorkemkk.github.io/OtonomSimulasyon/src/menu.html

> Developed as an undergraduate graduation project. The simulation UI is currently in Turkish.

## Features

- **Neuroevolution Driving Agent:**
  - Configurable population size for parallel multi-car training.
  - 13-ray sensor array (11 forward, 2 rear) detecting walls, surrounding vehicles, and red traffic lights (3 object channels per ray + speed input = 40 inputs, 24 hidden nodes, 4 outputs).
  - Generational evolution via elitism, crossover, and mutation.
  - Lane-centering, route-progress, and goal-completion scoring (`FitnessSystem`) with stall/loop detection.
  - Save, load, and reset trained neural network weights in `localStorage`.
- **Live Telemetry & Visualization:**
  - Real-time neural network activation and weight visualizer.
  - Expandable dynamic MiniMap navigation view.
  - Per-generation best-score chart (`LearningGraph`).
- **Traffic Simulation:**
  - Bi-directional traffic vehicles (`TrafficManager`) that follow lane graphs, obey traffic lights, and react to lead vehicles.
  - Configurable traffic density and speed multiplier from the main menu.
- **Manual Free-Drive Mode:**
  - Switch off AI control and drive manually (`WASD` / arrow keys) with live speed (KM/H) and RPM gauges.
- **Interactive World Editor:**
  - Drag-and-drop road graph builder with stop, yield, crosswalk, parking, traffic light, start, and target markers.
  - OpenStreetMap (OSM) import plus `.world` file export/import.
  - Buildings, trees, and `SpatialHash`-accelerated collision/rendering queries.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS)
- npm

### Run Locally

```bash
git clone https://github.com/GorkemKK/OtonomSimulasyon.git
cd OtonomSimulasyon
npm install
npm start
```

## Project Structure

```text
├── main.js                 # Electron main process and BrowserWindow setup
├── preload.js              # Electron preload script
├── package.json            # Dependencies and electron-builder config
├── logo.png                # Application icon
└── src/
    ├── menu.html           # Main menu, settings modal, and background traffic canvas
    ├── menu-sim.js         # Menu background simulation loop
    └── sim/
        ├── index.html      # Simulation and manual drive view
        ├── style.css       # HUD, side panel, and gauge styles
        ├── config.js       # Physics, sensor, network, mutation, and traffic constants
        ├── main.js         # Simulation loop and genetic algorithm orchestration
        ├── car.js          # Vehicle physics, collision handling, and brain integration
        ├── sensor.js       # 13-ray distance and object-type sensor
        ├── network.js      # Feedforward neural network, crossover, and mutation
        ├── controls.js     # Keyboard and AI control inputs
        ├── fitnessSystem.js# Route and lane-centering fitness evaluation
        ├── trafficManager.js# Traffic spawning and lane-following behavior
        ├── learningGraph.js# Generational fitness chart
        ├── miniMap.js      # Live MiniMap renderer
        ├── visualizer.js   # Neural network weight/activation visualizer
        ├── storage.js      # localStorage persistence helper
        ├── uiManager.js    # HUD, tab switching, and notifications
        ├── utils.js        # Geometry and intersection helpers
        └── world/          # World editor, OSM importer, and saved `.world` maps
```

## Acknowledgments

Adapted from Radu Mariescu-Istodor's *Self-Driving Car* and *Virtual World* series, extended with an Electron desktop wrapper, multi-generation neuroevolution training loop, traffic manager, route-based fitness system, manual-drive telemetry gauges, and a Turkish UI.

## License

Licensed under the [ISC](package.json) license.
