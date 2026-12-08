# GeoJSON island detection service

## Overview

This project implements a microservice for processing geospatial data in GeoJSON format.
The service detects closed loops ("islands") formed by `LineString` features and converts them into `Polygon` features.

An additional bounding polygon is generated to cover all detected islands.

The implementation follows the requirements described in the test assignment, including strict coordinate matching, grouping by feature type, and cycle detection.

## Key concepts

### What is an "island"?

An island is a closed loop formed by one or more `LineString` features such that:

* All segments share the same `type` property
* Segments are connected end-to-end
* The path forms a closed cycle

## How it works

### 1. Input validation

Accepts only valid GeoJSON `FeatureCollection`
Ensures `features` is an array
Returns `400` for invalid JSON or structure

### 2. Filtering

Ignores all `Point` features
Processes only `LineString`

### 3. Grouping

Groups all `LineString` features by `properties.type`

### 4. Graph сonstruction

Each `LineString` is treated as a node
An edge exists if two segments share endpoints

### 5. Connected сomponents

Depth-first search (DFS) is used to find connected components

### 6. Cycle detection

A component is considered a valid island if:
Every endpoint appears exactly twice (degree = 2)

### 7. Polygon construction

Coordinates are merged into a continuous ring
Direction of segments is adjusted if needed
Full coordinate chains are preserved

### 8. Boundary polygon

If at least one island is found:

A bounding box is calculated
A new `Polygon` is added with:

{ "class": "boundaries" }

## API

### Endpoint

POST /process

### Request

* Content-Type: `application/json`
* Body: GeoJSON `FeatureCollection`


### Response

* Content-Type: `application/json`
* Returns GeoJSON `FeatureCollection` with:

  * Detected islands as `Polygon`
  * Optional bounding polygon

### Status codes

 Code  Description               
 -------------------------------- 
 200   Success                   
 400   Invalid JSON or structure 


## Project structure

src/
  app.js                # Express app configuration
  server.js             # Entry point
  routes/
    process.js          # Main API endpoint
  services/
    islandService.js    # Core island detection logic
Dockerfile
package.json
README.md


## Running the project

### 1. Build docker image
docker build -t island-service .

### 2. Run container
docker run -p 8080:8080 island-service

### 3. Test the service
curl -X POST http://localhost:8080/process \
  -H "Content-Type: application/json" \
  -d @samples/re_12021310131033.json \
  -o output.json


### 4. Visualize result

Open: https://geojson.io
Paste contents of `output.json`


## Performance

Supports up to ~10,000 features per request
Uses adjacency graph + DFS (linear complexity relative to edges)


## Edge cases handled

* No `LineString` → empty response
* Multiple islands of same type
* Disconnected segments ignored
* Direction of segments handled automatically
* Exact coordinate matching enforced


## Design decisions

### Why graph-based approach?

Graph modeling allows:

* Efficient detection of connected components
* Clear validation of cycle structure
* Scalability for large inputs


### Why degree check for cycles?

A valid cycle must satisfy:

Each node has exactly two connections

This ensures a closed loop without branches.


### Why not floating comparison?

The assignment guarantees exact coordinate matching,
so strict equality comparison avoids unnecessary complexity.


## AI usage

AI tools were used in a limited and supportive capacity:

* Assistance with configuring server connectivity (Express setup and routing structure)
* Help in organizing project structure and module separation
* Support in designing and refining the coordinate chaining logic (cycle reconstruction) inside `islandService`

All core logic, including:

* graph construction
* DFS traversal
* cycle validation
* polygon generation

was implemented manually.


## Notes

* The service strictly follows GeoJSON standards
* Output polygons represent actual traversal paths
* No use of external geospatial libraries (pure algorithmic solution)


## Conclusion

This service provides a robust and scalable solution for detecting closed geometric structures in GeoJSON data, using graph theory and deterministic traversal algorithms.