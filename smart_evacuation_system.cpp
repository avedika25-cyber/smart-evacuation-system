#include <algorithm>
#include <iostream>
#include <limits>
#include <queue>
#include <string>
#include <vector>
using namespace std;

const int INF = numeric_limits<int>::max();

struct Edge {
    int destination;
    int weight;
};

class EvacuationSystem {
private:
    int locations;
    vector<vector<Edge>> graph;
    vector<bool> blocked;
    vector<int> distanceFromSource;
    vector<int> parentNode;

public:
    EvacuationSystem() {
        locations = 0;
    }

    void createGraph() {
        cout << "\nEnter number of locations: ";
        cin >> locations;

        if (locations <= 0) {
            cout << "Invalid number of locations.\n";
            locations = 0;
            return;
        }

        graph.assign(locations + 1, vector<Edge>());
        blocked.assign(locations + 1, false);
        distanceFromSource.assign(locations + 1, INF);
        parentNode.assign(locations + 1, -1);

        int roads;
        cout << "Enter number of roads: ";
        cin >> roads;

        cout << "\nEnter roads in this format: source destination distance\n";
        for (int i = 0; i < roads; i++) {
            int u, v, w;
            cout << "Road " << i + 1 << ": ";
            cin >> u >> v >> w;
            addRoad(u, v, w);
        }

        cout << "\nGraph created successfully.\n";
    }

    void addRoad(int u, int v, int w) {
        if (!isValidLocation(u) || !isValidLocation(v) || w <= 0) {
            cout << "Invalid road ignored.\n";
            return;
        }

        graph[u].push_back({v, w});
        graph[v].push_back({u, w});
    }

    void markDisasterZones() {
        if (!isGraphCreated()) {
            return;
        }

        int count;
        cout << "\nEnter number of blocked/disaster locations: ";
        cin >> count;

        cout << "Enter blocked location numbers:\n";
        for (int i = 0; i < count; i++) {
            int location;
            cin >> location;

            if (isValidLocation(location)) {
                blocked[location] = true;
            } else {
                cout << "Invalid location skipped: " << location << "\n";
            }
        }

        cout << "Disaster zones updated.\n";
    }

    void findShortestWeightedPath() {
        if (!isGraphCreated()) {
            return;
        }

        int source, destination;
        cout << "\nEnter source location: ";
        cin >> source;
        cout << "Enter destination location: ";
        cin >> destination;

        if (!canUseLocation(source) || !canUseLocation(destination)) {
            cout << "Source or destination is invalid/blocked.\n";
            return;
        }

        dijkstra(source);
        printPath(destination, "Shortest Safe Path using Dijkstra");
    }

    void findMinimumRoadPath() {
        if (!isGraphCreated()) {
            return;
        }

        int source, destination;
        cout << "\nEnter source location: ";
        cin >> source;
        cout << "Enter destination location: ";
        cin >> destination;

        if (!canUseLocation(source) || !canUseLocation(destination)) {
            cout << "Source or destination is invalid/blocked.\n";
            return;
        }

        bfs(source);
        printPath(destination, "Minimum Road Count Path using BFS");
    }

    void findNearestShelter() {
        if (!isGraphCreated()) {
            return;
        }

        int source, count;
        cout << "\nEnter current/source location: ";
        cin >> source;

        if (!canUseLocation(source)) {
            cout << "Source location is invalid/blocked.\n";
            return;
        }

        cout << "Enter number of shelter locations: ";
        cin >> count;

        vector<int> shelters(count);
        cout << "Enter shelter location numbers:\n";
        for (int i = 0; i < count; i++) {
            cin >> shelters[i];
        }

        dijkstra(source);
        int bestShelter = findBestShelter(shelters);

        if (bestShelter == -1) {
            cout << "\nNo reachable safe shelter found.\n";
            return;
        }

        cout << "\nNearest Safe Shelter: " << bestShelter << "\n";
        printPath(bestShelter, "Best Shelter Route");
    }

    void showMapSummary() {
        if (!isGraphCreated()) {
            return;
        }

        cout << "\n========== MAP SUMMARY ==========\n";
        cout << "Total locations: " << locations << "\n";
        cout << "Blocked locations: ";

        bool foundBlocked = false;
        for (int i = 1; i <= locations; i++) {
            if (blocked[i]) {
                cout << i << " ";
                foundBlocked = true;
            }
        }

        if (!foundBlocked) {
            cout << "None";
        }

        cout << "\n\nRoad connections:\n";
        for (int i = 1; i <= locations; i++) {
            cout << "Location " << i;
            if (blocked[i]) {
                cout << " [BLOCKED]";
            }
            cout << " -> ";

            if (graph[i].empty()) {
                cout << "No roads";
            }

            for (Edge edge : graph[i]) {
                cout << "(" << edge.destination << ", " << edge.weight << " km) ";
            }
            cout << "\n";
        }
    }

    void resetSystem() {
        locations = 0;
        graph.clear();
        blocked.clear();
        distanceFromSource.clear();
        parentNode.clear();
        cout << "\nSystem reset completed.\n";
    }

private:
    bool isGraphCreated() {
        if (locations == 0) {
            cout << "\nPlease create the map/graph first.\n";
            return false;
        }
        return true;
    }

    bool isValidLocation(int location) {
        return location >= 1 && location <= locations;
    }

    bool canUseLocation(int location) {
        return isValidLocation(location) && !blocked[location];
    }

    void dijkstra(int source) {
        fill(distanceFromSource.begin(), distanceFromSource.end(), INF);
        fill(parentNode.begin(), parentNode.end(), -1);

        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
        distanceFromSource[source] = 0;
        pq.push({0, source});

        while (!pq.empty()) {
            int currentDistance = pq.top().first;
            int node = pq.top().second;
            pq.pop();

            if (currentDistance != distanceFromSource[node] || blocked[node]) {
                continue;
            }

            for (Edge edge : graph[node]) {
                int next = edge.destination;
                int weight = edge.weight;

                if (blocked[next]) {
                    continue;
                }

                if (distanceFromSource[node] != INF &&
                    distanceFromSource[node] + weight < distanceFromSource[next]) {
                    distanceFromSource[next] = distanceFromSource[node] + weight;
                    parentNode[next] = node;
                    pq.push({distanceFromSource[next], next});
                }
            }
        }
    }

    void bfs(int source) {
        fill(distanceFromSource.begin(), distanceFromSource.end(), INF);
        fill(parentNode.begin(), parentNode.end(), -1);

        queue<int> q;
        distanceFromSource[source] = 0;
        q.push(source);

        while (!q.empty()) {
            int node = q.front();
            q.pop();

            if (blocked[node]) {
                continue;
            }

            for (Edge edge : graph[node]) {
                int next = edge.destination;

                if (blocked[next]) {
                    continue;
                }

                if (distanceFromSource[next] == INF) {
                    distanceFromSource[next] = distanceFromSource[node] + 1;
                    parentNode[next] = node;
                    q.push(next);
                }
            }
        }
    }

    int findBestShelter(vector<int> shelters) {
        int bestShelter = -1;
        int minimumDistance = INF;

        for (int shelter : shelters) {
            if (isValidLocation(shelter) && !blocked[shelter] &&
                distanceFromSource[shelter] < minimumDistance) {
                minimumDistance = distanceFromSource[shelter];
                bestShelter = shelter;
            }
        }

        return bestShelter;
    }

    void printPath(int destination, string title) {
        cout << "\n========== " << title << " ==========\n";

        if (!isValidLocation(destination) || distanceFromSource[destination] == INF) {
            cout << "No safe evacuation route available.\n";
            return;
        }

        vector<int> path;
        int current = destination;

        while (current != -1) {
            path.push_back(current);
            current = parentNode[current];
        }

        reverse(path.begin(), path.end());

        cout << "Route: ";
        for (int i = 0; i < (int)path.size(); i++) {
            cout << path[i];
            if (i != (int)path.size() - 1) {
                cout << " -> ";
            }
        }

        cout << "\nTotal cost/distance: " << distanceFromSource[destination] << "\n";
    }
};

void showHeader() {
    cout << "\n========================================\n";
    cout << "        SMART EVACUATION SYSTEM\n";
    cout << "========================================\n";
    cout << "DAA Project: BFS and Dijkstra Algorithm\n";
}

void showMenu() {
    cout << "\n\n--------------- MENU ---------------\n";
    cout << "1. Create City Map\n";
    cout << "2. Mark Disaster / Blocked Locations\n";
    cout << "3. Find Shortest Safe Path (Dijkstra)\n";
    cout << "4. Find Minimum Road Path (BFS)\n";
    cout << "5. Find Nearest Shelter\n";
    cout << "6. Show Map Summary\n";
    cout << "7. Reset System\n";
    cout << "8. Exit\n";
    cout << "Enter your choice: ";
}

int main() {
    EvacuationSystem system;
    int choice;

    showHeader();

    do {
        showMenu();
        cin >> choice;

        if (cin.fail()) {
            cin.clear();
            cin.ignore(numeric_limits<streamsize>::max(), '\n');
            cout << "Invalid input. Please enter a number.\n";
            continue;
        }

        switch (choice) {
            case 1:
                system.createGraph();
                break;
            case 2:
                system.markDisasterZones();
                break;
            case 3:
                system.findShortestWeightedPath();
                break;
            case 4:
                system.findMinimumRoadPath();
                break;
            case 5:
                system.findNearestShelter();
                break;
            case 6:
                system.showMapSummary();
                break;
            case 7:
                system.resetSystem();
                break;
            case 8:
                cout << "\nThank you for using Smart Evacuation System.\n";
                break;
            default:
                cout << "Invalid choice. Try again.\n";
        }
    } while (choice != 8);

    return 0;
}
