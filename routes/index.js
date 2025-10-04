import { Router } from "express";
const router = Router();

router.get("/", (_req, res) => {
  res.json({
    version: "v1",
    endpoints: [
      "POST   /v1/customer",
      "GET    /v1/customer",
      "GET    /v1/customer/:id",
      "DELETE /v1/customer/:id"
    ],
    semantics: {
      update: "not required",
      conditionalRead: "If-None-Match + ETag -> 304 Not Modified"
    },
    headers: ["Content-Type", "ETag", "If-None-Match"]
  });
});

export default router;
