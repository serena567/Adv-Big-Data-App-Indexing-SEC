import express from "express";
import indexRouter from "./routes/index.js";
import customerRouter from "./routes/customerEndpoint.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => res.status(200).send("OK"));

app.use("/", indexRouter);
app.use("/", customerRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal Server Error" });
});

const PORT = process.env.PORT || 3100;
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
