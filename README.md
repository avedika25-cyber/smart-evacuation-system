# Smart Evacuation System

This is a DAA project based on graph algorithms. It includes both a C++ console version and an interactive website version.

## Algorithms Used

- Dijkstra Algorithm for shortest weighted safe path
- BFS for minimum number of roads

## Features

- Create city map using locations and roads
- Mark disaster or blocked locations
- Find shortest safe route
- Find route with minimum number of roads
- Find nearest safe shelter
- Display map summary

## Website Version

Open this file in a browser:

```text
index.html
```

The website lets you add roads, block disaster zones, run Dijkstra/BFS, and view the route on a visual graph.

## C++ Version

Open terminal in this folder and compile:

```bash
g++ smart_evacuation_system.cpp -o smart_evacuation_system.exe
```

Run:

```bash
./smart_evacuation_system.exe
```

On Windows PowerShell, use:

```powershell
.\smart_evacuation_system.exe
```
