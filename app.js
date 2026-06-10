const canvas = document.getElementById("mapCanvas");
const ctx = canvas.getContext("2d");

const state = {
  locations: 8,
  roads: [],
  blocked: new Set([4]),
  shelters: new Set([6, 8]),
  path: [],
  algorithm: "Ready",
  cost: null,
  positions: []
};

const controls = {
  locationCount: document.getElementById("locationCount"),
  roadFrom: document.getElementById("roadFrom"),
  roadTo: document.getElementById("roadTo"),
  roadWeight: document.getElementById("roadWeight"),
  blockedInput: document.getElementById("blockedInput"),
  shelterInput: document.getElementById("shelterInput"),
  sourceInput: document.getElementById("sourceInput"),
  destinationInput: document.getElementById("destinationInput"),
  algorithmName: document.getElementById("algorithmName"),
  routeText: document.getElementById("routeText"),
  costText: document.getElementById("costText"),
  roadList: document.getElementById("roadList")
};

function loadSampleMap() {
  state.locations = 8;
  state.roads = [
    { from: 1, to: 2, weight: 4 },
    { from: 1, to: 3, weight: 2 },
    { from: 2, to: 5, weight: 6 },
    { from: 3, to: 5, weight: 3 },
    { from: 3, to: 4, weight: 5 },
    { from: 4, to: 7, weight: 4 },
    { from: 5, to: 6, weight: 2 },
    { from: 6, to: 8, weight: 4 },
    { from: 7, to: 8, weight: 3 }
  ];
  state.blocked = new Set([4]);
  state.shelters = new Set([6, 8]);
  state.path = [];
  state.algorithm = "Ready";
  state.cost = null;
  syncInputs();
  render();
}

function syncInputs() {
  controls.locationCount.value = state.locations;
  controls.blockedInput.value = [...state.blocked].join(", ");
  controls.shelterInput.value = [...state.shelters].join(", ");
}

function createMap() {
  const count = Number(controls.locationCount.value);

  if (!Number.isInteger(count) || count < 2 || count > 12) {
    showResult("Invalid Map", [], null, "Use 2 to 12 locations.");
    return;
  }

  state.locations = count;
  state.roads = [];
  state.blocked.clear();
  state.shelters.clear();
  state.path = [];
  state.algorithm = "Map Created";
  state.cost = null;
  syncInputs();
  render();
}

function addRoad() {
  const from = Number(controls.roadFrom.value);
  const to = Number(controls.roadTo.value);
  const weight = Number(controls.roadWeight.value);

  if (!isValidNode(from) || !isValidNode(to) || from === to || weight <= 0) {
    showResult("Invalid Road", [], null, "Check from, to, and distance.");
    return;
  }

  const existing = state.roads.find((road) =>
    (road.from === from && road.to === to) || (road.from === to && road.to === from)
  );

  if (existing) {
    existing.weight = weight;
  } else {
    state.roads.push({ from, to, weight });
  }

  state.path = [];
  state.algorithm = "Road Added";
  state.cost = null;
  render();
}

function applyBlocked() {
  state.blocked = new Set(parseNodeList(controls.blockedInput.value));
  state.path = [];
  state.algorithm = "Disaster Zones Updated";
  state.cost = null;
  render();
}

function applyShelters() {
  state.shelters = new Set(parseNodeList(controls.shelterInput.value));
}

function parseNodeList(value) {
  return value
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((num) => isValidNode(num));
}

function isValidNode(node) {
  return Number.isInteger(node) && node >= 1 && node <= state.locations;
}

function buildGraph() {
  const graph = Array.from({ length: state.locations + 1 }, () => []);
  for (const road of state.roads) {
    graph[road.from].push({ node: road.to, weight: road.weight });
    graph[road.to].push({ node: road.from, weight: road.weight });
  }
  return graph;
}

function dijkstra(source) {
  const graph = buildGraph();
  const dist = Array(state.locations + 1).fill(Infinity);
  const parent = Array(state.locations + 1).fill(-1);
  const visited = Array(state.locations + 1).fill(false);

  dist[source] = 0;

  for (let step = 1; step <= state.locations; step++) {
    let current = -1;
    for (let node = 1; node <= state.locations; node++) {
      if (!visited[node] && !state.blocked.has(node) && (current === -1 || dist[node] < dist[current])) {
        current = node;
      }
    }

    if (current === -1 || dist[current] === Infinity) break;

    visited[current] = true;

    for (const edge of graph[current]) {
      if (state.blocked.has(edge.node)) continue;
      const nextDistance = dist[current] + edge.weight;
      if (nextDistance < dist[edge.node]) {
        dist[edge.node] = nextDistance;
        parent[edge.node] = current;
      }
    }
  }

  return { dist, parent };
}

function bfs(source) {
  const graph = buildGraph();
  const dist = Array(state.locations + 1).fill(Infinity);
  const parent = Array(state.locations + 1).fill(-1);
  const queue = [source];

  dist[source] = 0;

  while (queue.length > 0) {
    const current = queue.shift();
    for (const edge of graph[current]) {
      if (state.blocked.has(edge.node)) continue;
      if (dist[edge.node] === Infinity) {
        dist[edge.node] = dist[current] + 1;
        parent[edge.node] = current;
        queue.push(edge.node);
      }
    }
  }

  return { dist, parent };
}

function runDijkstra() {
  const source = Number(controls.sourceInput.value);
  const destination = Number(controls.destinationInput.value);

  if (!canSearch(source, destination)) return;

  const result = dijkstra(source);
  const path = getPath(result.parent, source, destination);
  showResult("Dijkstra", path, result.dist[destination], "No safe weighted route found.");
}

function runBfs() {
  const source = Number(controls.sourceInput.value);
  const destination = Number(controls.destinationInput.value);

  if (!canSearch(source, destination)) return;

  const result = bfs(source);
  const path = getPath(result.parent, source, destination);
  showResult("BFS", path, result.dist[destination], "No safe road-count route found.");
}

function runNearestShelter() {
  applyShelters();
  const source = Number(controls.sourceInput.value);

  if (!isValidNode(source) || state.blocked.has(source)) {
    showResult("Nearest Shelter", [], null, "Source is invalid or blocked.");
    return;
  }

  const result = dijkstra(source);
  let best = -1;
  let bestDistance = Infinity;

  for (const shelter of state.shelters) {
    if (!state.blocked.has(shelter) && result.dist[shelter] < bestDistance) {
      best = shelter;
      bestDistance = result.dist[shelter];
    }
  }

  if (best === -1) {
    showResult("Nearest Shelter", [], null, "No reachable shelter found.");
    return;
  }

  const path = getPath(result.parent, source, best);
  showResult("Nearest Shelter", path, bestDistance, "No reachable shelter found.");
}

function canSearch(source, destination) {
  if (!isValidNode(source) || !isValidNode(destination)) {
    showResult("Invalid Search", [], null, "Source or destination is invalid.");
    return false;
  }

  if (state.blocked.has(source) || state.blocked.has(destination)) {
    showResult("Blocked Search", [], null, "Source or destination is blocked.");
    return false;
  }

  return true;
}

function getPath(parent, source, destination) {
  if (source === destination) {
    return [source];
  }

  const path = [];
  let current = destination;

  while (current !== -1) {
    path.push(current);
    current = parent[current];
  }

  path.reverse();
  return path.length === 1 && parent[destination] === -1 ? [] : path;
}

function showResult(name, path, cost, emptyMessage) {
  state.algorithm = name;
  state.path = path;
  state.cost = Number.isFinite(cost) ? cost : null;

  controls.algorithmName.textContent = name;
  controls.routeText.textContent = path.length ? path.join(" -> ") : emptyMessage;
  controls.costText.textContent = state.cost === null ? "-" : String(state.cost);
  drawMap();
}

function calculatePositions() {
  const width = canvas.width;
  const height = canvas.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const radiusX = Math.max(210, width * 0.34);
  const radiusY = Math.max(145, height * 0.28);
  const positions = Array(state.locations + 1).fill(null);

  for (let node = 1; node <= state.locations; node++) {
    const angle = -Math.PI / 2 + ((node - 1) * 2 * Math.PI) / state.locations;
    positions[node] = {
      x: centerX + Math.cos(angle) * radiusX,
      y: centerY + Math.sin(angle) * radiusY
    };
  }

  state.positions = positions;
}

function drawMap() {
  resizeCanvas();
  calculatePositions();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawRoads();
  drawNodes();
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(700, Math.floor(rect.width * ratio));
  canvas.height = Math.max(360, Math.floor(rect.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawGrid() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.save();
  ctx.strokeStyle = "#e5edf6";
  ctx.lineWidth = 1;

  for (let x = 24; x < width; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 24; y < height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoads() {
  const pathEdges = new Set();
  for (let i = 0; i < state.path.length - 1; i++) {
    pathEdges.add(edgeKey(state.path[i], state.path[i + 1]));
  }

  for (const road of state.roads) {
    const a = state.positions[road.from];
    const b = state.positions[road.to];
    const active = pathEdges.has(edgeKey(road.from, road.to));

    ctx.beginPath();
    ctx.moveTo(a.x / (window.devicePixelRatio || 1), a.y / (window.devicePixelRatio || 1));
    ctx.lineTo(b.x / (window.devicePixelRatio || 1), b.y / (window.devicePixelRatio || 1));
    ctx.strokeStyle = active ? "#15803d" : "#94a3b8";
    ctx.lineWidth = active ? 5 : 2;
    ctx.stroke();

    const midX = (a.x + b.x) / 2 / (window.devicePixelRatio || 1);
    const midY = (a.y + b.y) / 2 / (window.devicePixelRatio || 1);
    drawWeight(midX, midY, road.weight);
  }
}

function drawWeight(x, y, weight) {
  ctx.save();
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  roundRect(x - 15, y - 12, 30, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#334155";
  ctx.font = "700 12px Segoe UI";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(weight, x, y + 1);
  ctx.restore();
}

function drawNodes() {
  for (let node = 1; node <= state.locations; node++) {
    const point = state.positions[node];
    const x = point.x / (window.devicePixelRatio || 1);
    const y = point.y / (window.devicePixelRatio || 1);
    const inPath = state.path.includes(node);
    const isBlocked = state.blocked.has(node);
    const isShelter = state.shelters.has(node);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 23, 0, Math.PI * 2);
    ctx.fillStyle = isBlocked ? "#dc2626" : isShelter ? "#15803d" : inPath ? "#2563eb" : "#ffffff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = inPath ? "#93c5fd" : "#cbd5e1";
    ctx.stroke();

    ctx.fillStyle = isBlocked || isShelter || inPath ? "#ffffff" : "#152238";
    ctx.font = "800 15px Segoe UI";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node, x, y);

    if (isShelter && !isBlocked) {
      ctx.fillStyle = "#15803d";
      ctx.font = "700 11px Segoe UI";
      ctx.fillText("Shelter", x, y + 36);
    }
    ctx.restore();
  }
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function edgeKey(a, b) {
  return [Math.min(a, b), Math.max(a, b)].join("-");
}

function renderRoadList() {
  controls.roadList.innerHTML = "";

  if (state.roads.length === 0) {
    const empty = document.createElement("div");
    empty.className = "road-chip";
    empty.textContent = "No roads added";
    controls.roadList.appendChild(empty);
    return;
  }

  for (const road of state.roads) {
    const item = document.createElement("div");
    item.className = "road-chip";
    item.textContent = `${road.from} <-> ${road.to} : ${road.weight} km`;
    controls.roadList.appendChild(item);
  }
}

function render() {
  controls.algorithmName.textContent = state.algorithm;
  controls.routeText.textContent = state.path.length ? state.path.join(" -> ") : "No route selected";
  controls.costText.textContent = state.cost === null ? "-" : String(state.cost);
  renderRoadList();
  drawMap();
}

document.getElementById("createMapBtn").addEventListener("click", createMap);
document.getElementById("addRoadBtn").addEventListener("click", addRoad);
document.getElementById("applyBlockedBtn").addEventListener("click", applyBlocked);
document.getElementById("dijkstraBtn").addEventListener("click", runDijkstra);
document.getElementById("bfsBtn").addEventListener("click", runBfs);
document.getElementById("shelterBtn").addEventListener("click", runNearestShelter);
document.getElementById("sampleBtn").addEventListener("click", loadSampleMap);
document.getElementById("resetBtn").addEventListener("click", createMap);
window.addEventListener("resize", drawMap);

loadSampleMap();
