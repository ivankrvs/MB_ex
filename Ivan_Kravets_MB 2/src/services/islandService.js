function pointKey(coord) {
  return `${coord[0]},${coord[1]}`;
}

//cтроим граф линий
//вершина - индекс LineString
//ребро - линии соединяются концами
function buildGraph(features) {
  const graph = {};

  for (let i = 0; i < features.length; i++) {
    graph[i] = [];
  }

  for (let i = 0; i < features.length; i++) {
    const coords1 = features[i].geometry.coordinates;
    const start1 = pointKey(coords1[0]);
    const end1 = pointKey(coords1[coords1.length - 1]);

    for (let j = i + 1; j < features.length; j++) {
      const coords2 = features[j].geometry.coordinates;
      const start2 = pointKey(coords2[0]);
      const end2 = pointKey(coords2[coords2.length - 1]);

      const connected =
        start1 === start2 ||
        start1 === end2 ||
        end1 === start2 ||
        end1 === end2;

      if (connected) {
        graph[i].push(j);
        graph[j].push(i);
      }
    }
  }

  return graph;
}

//проходимся поиском в глубину по построенному графу
function dfs(start, graph, visited) {
  const stack = [start];
  const component = [];

  visited.add(start);

  while (stack.length > 0) {
    const node = stack.pop();
    component.push(node);

    for (const next of graph[node]) {
      if (!visited.has(next)) {
        visited.add(next);
        stack.push(next);
      }
    }
  }

  return component;
}

// получаем компоненты связности

function getLineComponents(graph) {
  const visited = new Set();
  const components = [];

  for (const nodeStr in graph) {
    const node = Number(nodeStr);

    if (!visited.has(node)) {
      components.push(dfs(node, graph, visited));
    }
  }

  return components;
}

//  проверяем на замкнутость компоненты (каждая точка степени 2)
function isClosedComponent(component, features) {
  const degree = {};

  for (const idx of component) {
    const coords = features[idx].geometry.coordinates;

    const start = pointKey(coords[0]);
    const end = pointKey(coords[coords.length - 1]);

    degree[start] = (degree[start] || 0) + 1;
    degree[end] = (degree[end] || 0) + 1;
  }

  for (const p in degree) {
    if (degree[p] !== 2) {
      return false;
    }
  }

  return true;
}

// собираем координаты отобранного полигона

function buildCycleCoordinates(component, features) {
  const used = new Set();
  const result = [];

  const firstIdx = component[0];
  const firstCoords = features[firstIdx].geometry.coordinates;

  result.push(...firstCoords);
  used.add(firstIdx);

  let currentPoint = pointKey(
    firstCoords[firstCoords.length - 1]
  );

  while (used.size < component.length) {
    let found = false;

    for (const idx of component) {
      if (used.has(idx)) continue;

      const coords = features[idx].geometry.coordinates;
      const start = pointKey(coords[0]);
      const end = pointKey(coords[coords.length - 1]);

      if (start === currentPoint) {
        result.push(...coords.slice(1));
        currentPoint = end;
        used.add(idx);
        found = true;
        break;
      }

      if (end === currentPoint) {
        result.push(...coords.slice(0, -1).reverse());
        currentPoint = start;
        used.add(idx);
        found = true;
        break;
      }
    }

    if (!found) return null;
  }

  return result;
}

module.exports = {
  buildGraph,
  getLineComponents,
  isClosedComponent,
  buildCycleCoordinates
};