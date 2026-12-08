const {
  buildGraph,
  getLineComponents,
  isClosedComponent,
  buildCycleCoordinates
} = require("../services/islandService");

module.exports = function process(req, res) {
  const body = req.body;

  // проверка на существование body и то, что это object
  if (!body || typeof body !== "object") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  // проверка на то, что это FeatureCollection
  if (body.type !== "FeatureCollection") {
    return res.status(400).json({ error: "Not a FeatureCollection" });
  }

  // проверка на то, что feature - array
  if (!Array.isArray(body.features)) {
    return res.status(400).json({
      error: "FeatureCollection.features must be an array"
    });
  }

  // фильтр LineString
  const lineStrings = [];

  for (const feature of body.features) {
    if (
      feature &&
      feature.type === "Feature" &&
      feature.geometry &&
      feature.geometry.type === "LineString"
    ) {
      lineStrings.push(feature);
    }
  }

  // если нет линий
  if (lineStrings.length === 0) {
    return res.status(200).json({
      type: "FeatureCollection",
      features: []
    });
  }

  // группировка по properties.type
  const byType = {};

  for (const feature of lineStrings) {
    const t = feature.properties?.type;
    if (!byType[t]) byType[t] = [];
    byType[t].push(feature);
  }

  const resultFeatures = [];

  // обрабатка каждого type отдельно
  for (const type in byType) {
    const featuresOfType = byType[type];

    // строим граф только для текущего type
    const graph = buildGraph(featuresOfType);
    const components = getLineComponents(graph);

    for (const component of components) {
      // замкнутость
      if (!isClosedComponent(component, featuresOfType)) continue;

      const ring = buildCycleCoordinates(component, featuresOfType);
      if (!ring) continue;

      resultFeatures.push({
        type: "Feature",
        properties: { type },
        geometry: {
          type: "Polygon",
          coordinates: [ring]
        }
      });
    }
  }


if (resultFeatures.length > 0) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const feature of resultFeatures) {
    const ring = feature.geometry.coordinates[0];

    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  const boundaryRing = [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
    [minX, minY],
  ];

  resultFeatures.push({
    type: "Feature",
    properties: { class: "boundaries" },
    geometry: {
      type: "Polygon",
      coordinates: [boundaryRing],
    },
  });
}

  return res.status(200).json({
    type: "FeatureCollection",
    features: resultFeatures
  });
};