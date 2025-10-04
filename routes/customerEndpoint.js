import { Router } from "express";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { etagOf } from "../utils/etag.js";

const router = Router();

// JSON Schema for e-commerce customer data plan
const customerSchema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "EcommerceCustomer",
  type: "object",
  properties: {
    objectId: { type: "string" },
    objectType: { type: "string", const: "customer" },

    profile: {
      type: "object",
      properties: {
        email: { type: "string", format: "email" },
        name: { type: "string" },
        phone: { type: "string" },
        registeredAt: { type: "string" }
      },
      required: ["email", "name", "registeredAt"]
    },

    membership: {
      type: "object",
      properties: {
        tier: { type: "string", enum: ["standard", "silver", "gold", "platinum"] },
        points: { type: "number", minimum: 0 }
      },
      required: ["tier"]
    },

    preferences: {
      type: "object",
      properties: {
        categories: { type: "array", items: { type: "string" } },
        brands: { type: "array", items: { type: "string" } },
        newsletterOptIn: { type: "boolean" }
      }
    },

    addresses: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          line1: { type: "string" },
          line2: { type: "string" },
          city:  { type: "string" },
          state: { type: "string" },
          zip:   { type: "string" },
          country: { type: "string" },
          isDefault: { type: "boolean" }
        },
        required: ["label", "line1", "city", "zip", "country"]
      }
    },

    recentOrders: {
      type: "array",
      items: {
        type: "object",
        properties: {
          orderId: { type: "string" },
          orderDate: { type: "string" },
          total: { type: "number" },
          currency: { type: "string" }
        },
        required: ["orderId", "orderDate", "total", "currency"]
      }
    }
  },
  required: ["objectType", "profile"],
  additionalProperties: true
};

// Ajv validator
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(customerSchema);

// In-memory key/value store: key=objectId, value={ data, etag }
const kv = new Map();

// Create
router.post("/v1/customer", (req, res) => {
  try {
    if (!req.body || req.get("content-length") === "0") {
      return res.status(400).send("Bad Request");
    }
    if (!validate(req.body)) {
      return res.status(400).json({ error: "Schema validation failed", details: validate.errors });
    }
    const body = { ...req.body };
    if (!body.objectId) {
      body.objectId = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    }
    const etag = etagOf(body);        // ✅ 用工具函数生成 ETag（ESM 友好）
    kv.set(body.objectId, { data: body, etag });
    res.set("ETag", etag);
    return res.status(201).json(body);
  } catch (e) {
    console.error(e);
    return res.status(500).send();
  }
});

// List
router.get("/v1/customer", (_req, res) => {
  try {
    const out = [];
    for (const [, v] of kv.entries()) out.push(v.data);
    return res.status(200).json(out);
  } catch (e) {
    console.error(e);
    return res.status(500).send();
  }
});

// Read by id with conditional read
router.get("/v1/customer/:id", (req, res) => {
  try {
    const hit = kv.get(req.params.id);
    if (!hit) return res.status(404).send("Not Found");
    const { data, etag } = hit;
    if (req.get("If-None-Match") && req.get("If-None-Match") === etag) {
      return res.status(304).send();
    }
    res.set("ETag", etag);
    return res.status(200).json(data);
  } catch (e) {
    console.error(e);
    return res.status(500).send();
  }
});

// Delete
router.delete("/v1/customer/:id", (req, res) => {
  try {
    const ok = kv.delete(req.params.id);
    if (!ok) return res.status(404).send("Not Found");
    return res.status(204).send();
  } catch (e) {
    console.error(e);
    return res.status(500).send();
  }
});

export default router;
