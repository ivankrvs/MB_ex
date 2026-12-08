const express = require("express");
const processRoute = require("./routes/process");

const app = express();

// парсинг JSON
app.use(express.json({ limit: "10mb" }));

// обработка битого JSON
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON" });
  }
  next(err);
});

// основной endpoint
app.post("/process", processRoute);

module.exports = app;