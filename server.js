require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const multer = require("multer");
const slugify = require("slugify");

const Category = require("./models/Category");
const Video = require("./models/Video");
const PricingPlan = require("./models/PricingPlan");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@example.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-password";
const UPLOAD_DIR = path.join(__dirname, "public", "uploads");

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(path.join(__dirname, "public")));
app.use("/admin", express.static(path.join(__dirname, "public", "admin")));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = slugify(path.basename(file.originalname, ext), { lower: true, strict: true });
    cb(null, `${Date.now()}-${base || "media"}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    // Large enough for 4K demo uploads. For production, prefer object storage/CDN.
    fileSize: 2 * 1024 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = file.mimetype.startsWith("video/") || file.mimetype.startsWith("image/");
    cb(allowed ? null : new Error("Only video and image uploads are allowed."), allowed);
  },
});

function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return res.status(401).json({ message: "Missing auth token." });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (_error) {
    return res.status(401).json({ message: "Invalid or expired auth token." });
  }
}

function normalizeSlug(value, fallback) {
  return slugify(value || fallback || "", { lower: true, strict: true, trim: true });
}

function parseBoolean(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value === "true" || value === "on";
  return false;
}

function parseFeatures(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    return value
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

async function seedDemoContent() {
  const categoryCount = await Category.countDocuments();
  if (categoryCount > 0) return;

  const categories = await Category.insertMany([
    { name: "Wedding", slug: "wedding", description: "Wedding films and highlight edits", order: 1 },
    { name: "Reels", slug: "reels", description: "Instagram reels and short-form edits", order: 2 },
    { name: "Commercial", slug: "commercial", description: "Ad films and business promos", order: 3 },
    { name: "Events", slug: "events", description: "Live events and festival coverage", order: 4 },
  ]);

  const bySlug = Object.fromEntries(categories.map((category) => [category.slug, category]));

  await Video.insertMany([
    {
      title: "Priya & Rohit Cinematic Wedding",
      slug: "priya-rohit-cinematic-wedding",
      description: "Feature-style wedding storytelling with emotional pacing and premium finishing.",
      category: bySlug.wedding._id,
      featured: true,
      emoji: "💍",
      durationLabel: "6 min feature cut",
      resolution: "4K export available",
    },
    {
      title: "Fashion Brand Campaign Reel",
      slug: "fashion-brand-campaign-reel",
      description: "Short-form brand campaign built for social growth and premium positioning.",
      category: bySlug.reels._id,
      featured: true,
      emoji: "🎬",
      durationLabel: "45 sec reel",
      resolution: "4K ready",
    },
    {
      title: "Product Launch Ad Film",
      slug: "product-launch-ad-film",
      description: "Commercial launch video for product marketing and paid campaigns.",
      category: bySlug.commercial._id,
      featured: true,
      emoji: "🏢",
      durationLabel: "30 sec ad film",
      resolution: "4K master",
    },
    {
      title: "Corporate Annual Event Coverage",
      slug: "corporate-annual-event-coverage",
      description: "Multi-camera highlights and social cutdowns from a live event.",
      category: bySlug.events._id,
      featured: false,
      emoji: "🎉",
      durationLabel: "3 min highlights",
      resolution: "UHD delivery",
    },
  ]);

  await PricingPlan.insertMany([
    {
      groupKey: "reels",
      groupLabel: "Reels",
      title: "Normal Reel",
      packageType: "Package 01",
      price: "₹800",
      priceNote: "per reel",
      features: [
        "Basic cut editing",
        "Music sync",
        "Standard colour correction",
        "Captions and text overlays",
        "1080p export",
      ],
      sortOrder: 1,
    },
    {
      groupKey: "reels",
      groupLabel: "Reels",
      title: "Cinematic Reel",
      packageType: "Package 02",
      price: "₹1,500",
      priceNote: "per reel",
      features: [
        "Story-driven cinematic edit",
        "Advanced transitions and sound design",
        "Cinema-grade colour finishing",
        "4K export available",
        "Priority delivery",
      ],
      featured: true,
      sortOrder: 2,
    },
    {
      groupKey: "wedding",
      groupLabel: "Wedding",
      title: "Semi Cinematic Film",
      packageType: "Plan 01",
      price: "₹3,500",
      priceNote: "full film",
      features: [
        "Semi-cinematic wedding treatment",
        "Custom music arrangement",
        "Highlight reel included",
        "HD and 4K export",
      ],
      featured: true,
      sortOrder: 1,
    },
    {
      groupKey: "commercial",
      groupLabel: "Commercial",
      title: "Premium Ad Package",
      packageType: "Premium",
      price: "Custom Quote",
      priceNote: "depends on scope",
      features: [
        "Ad film plus short-form cutdowns",
        "Premium cinematic finishing",
        "Horizontal and vertical delivery",
        "Priority timeline",
      ],
      sortOrder: 1,
    },
  ]);
}

app.post("/api/auth/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  if (email !== ADMIN_EMAIL) {
    return res.status(401).json({ message: "Invalid credentials." });
  }

  const passwordMatches = ADMIN_PASSWORD === password;
  if (!passwordMatches) {
    return res.status(401).json({ message: "Invalid credentials." });
  }

  const token = jwt.sign({ email }, JWT_SECRET, { expiresIn: "12h" });
  return res.json({ token, email });
}));

app.get("/api/site", asyncHandler(async (_req, res) => {
  const [categories, featuredVideos, galleryVideos, pricingPlans] = await Promise.all([
    Category.find({ active: true }).sort({ order: 1, name: 1 }).lean(),
    Video.find({ published: true, featured: true })
      .populate("category")
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
    Video.find({ published: true }).populate("category").sort({ createdAt: -1 }).lean(),
    PricingPlan.find({ active: true }).sort({ groupKey: 1, sortOrder: 1, createdAt: 1 }).lean(),
  ]);

  return res.json({
    categories,
    featuredVideos,
    galleryVideos,
    pricingPlans,
  });
}));

app.get("/api/categories", asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ order: 1, createdAt: 1 });
  res.json(categories);
}));

app.post("/api/categories", authRequired, asyncHandler(async (req, res) => {
  const category = await Category.create({
    name: req.body.name,
    slug: normalizeSlug(req.body.slug, req.body.name),
    description: req.body.description || "",
    order: Number(req.body.order || 0),
    active: parseBoolean(req.body.active),
  });
  res.status(201).json(category);
}));

app.put("/api/categories/:id", authRequired, asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    {
      name: req.body.name,
      slug: normalizeSlug(req.body.slug, req.body.name),
      description: req.body.description || "",
      order: Number(req.body.order || 0),
      active: parseBoolean(req.body.active),
    },
    { new: true, runValidators: true }
  );

  if (!category) {
    return res.status(404).json({ message: "Category not found." });
  }

  res.json(category);
}));

app.delete("/api/categories/:id", authRequired, asyncHandler(async (req, res) => {
  const inUse = await Video.exists({ category: req.params.id });
  if (inUse) {
    return res.status(400).json({ message: "Delete videos in this category first." });
  }

  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ message: "Category not found." });
  }

  res.json({ message: "Category deleted." });
}));

app.get("/api/videos", asyncHandler(async (_req, res) => {
  const videos = await Video.find().populate("category").sort({ createdAt: -1 });
  res.json(videos);
}));

app.post("/api/videos", authRequired, upload.single("media"), asyncHandler(async (req, res) => {
  const slug = normalizeSlug(req.body.slug, req.body.title);
  const video = await Video.create({
    title: req.body.title,
    slug,
    description: req.body.description || "",
    category: req.body.category,
    featured: parseBoolean(req.body.featured),
    published: parseBoolean(req.body.published),
    mediaType: req.file?.mimetype?.startsWith("image/") ? "image" : "video",
    filename: req.file?.filename || "",
    mimeType: req.file?.mimetype || "",
    size: req.file?.size || 0,
    emoji: req.body.emoji || "🎬",
    durationLabel: req.body.durationLabel || "",
    resolution: req.body.resolution || "4K ready",
    posterUrl: req.body.posterUrl || "",
  });

  const populated = await Video.findById(video._id).populate("category");
  res.status(201).json(populated);
}));

app.put("/api/videos/:id", authRequired, upload.single("media"), asyncHandler(async (req, res) => {
  const existing = await Video.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ message: "Video not found." });
  }

  const update = {
    title: req.body.title,
    slug: normalizeSlug(req.body.slug, req.body.title),
    description: req.body.description || "",
    category: req.body.category,
    featured: parseBoolean(req.body.featured),
    published: parseBoolean(req.body.published),
    emoji: req.body.emoji || "🎬",
    durationLabel: req.body.durationLabel || "",
    resolution: req.body.resolution || "4K ready",
    posterUrl: req.body.posterUrl || "",
  };

  if (req.file) {
    if (existing.filename) {
      fs.rm(path.join(UPLOAD_DIR, existing.filename), { force: true }, () => {});
    }
    update.mediaType = req.file.mimetype.startsWith("image/") ? "image" : "video";
    update.filename = req.file.filename;
    update.mimeType = req.file.mimetype;
    update.size = req.file.size;
  }

  const video = await Video.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  }).populate("category");

  res.json(video);
}));

app.delete("/api/videos/:id", authRequired, asyncHandler(async (req, res) => {
  const video = await Video.findByIdAndDelete(req.params.id);
  if (!video) {
    return res.status(404).json({ message: "Video not found." });
  }

  if (video.filename) {
    fs.rm(path.join(UPLOAD_DIR, video.filename), { force: true }, () => {});
  }

  res.json({ message: "Video deleted." });
}));

app.get("/api/pricing", asyncHandler(async (_req, res) => {
  const plans = await PricingPlan.find().sort({ groupKey: 1, sortOrder: 1, createdAt: 1 });
  res.json(plans);
}));

app.post("/api/pricing", authRequired, asyncHandler(async (req, res) => {
  const plan = await PricingPlan.create({
    groupKey: normalizeSlug(req.body.groupKey, req.body.groupLabel),
    groupLabel: req.body.groupLabel,
    title: req.body.title,
    packageType: req.body.packageType || "",
    price: req.body.price,
    priceNote: req.body.priceNote || "",
    features: parseFeatures(req.body.features),
    featured: parseBoolean(req.body.featured),
    active: parseBoolean(req.body.active),
    sortOrder: Number(req.body.sortOrder || 0),
    ctaLabel: req.body.ctaLabel || "Book This",
  });

  res.status(201).json(plan);
}));

app.put("/api/pricing/:id", authRequired, asyncHandler(async (req, res) => {
  const plan = await PricingPlan.findByIdAndUpdate(
    req.params.id,
    {
      groupKey: normalizeSlug(req.body.groupKey, req.body.groupLabel),
      groupLabel: req.body.groupLabel,
      title: req.body.title,
      packageType: req.body.packageType || "",
      price: req.body.price,
      priceNote: req.body.priceNote || "",
      features: parseFeatures(req.body.features),
      featured: parseBoolean(req.body.featured),
      active: parseBoolean(req.body.active),
      sortOrder: Number(req.body.sortOrder || 0),
      ctaLabel: req.body.ctaLabel || "Book This",
    },
    { new: true, runValidators: true }
  );

  if (!plan) {
    return res.status(404).json({ message: "Pricing plan not found." });
  }

  res.json(plan);
}));

app.delete("/api/pricing/:id", authRequired, asyncHandler(async (req, res) => {
  const plan = await PricingPlan.findByIdAndDelete(req.params.id);
  if (!plan) {
    return res.status(404).json({ message: "Pricing plan not found." });
  }

  res.json({ message: "Pricing plan deleted." });
}));

app.get("/api/admin/bootstrap", authRequired, asyncHandler(async (_req, res) => {
  const [categories, videos, pricing] = await Promise.all([
    Category.find().sort({ order: 1, createdAt: 1 }).lean(),
    Video.find().populate("category").sort({ createdAt: -1 }).lean(),
    PricingPlan.find().sort({ groupKey: 1, sortOrder: 1 }).lean(),
  ]);

  res.json({ categories, videos, pricing });
}));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  if (req.path.startsWith("/admin")) {
    return res.sendFile(path.join(__dirname, "public", "admin", "index.html"));
  }
  return res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((error, _req, res, _next) => {
  const status =
    error.name === "MulterError" ||
    error.name === "ValidationError" ||
    error.name === "CastError"
      ? 400
      : error.code === 11000
        ? 409
        : 500;

  if (error.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || {})[0] || "field";
    return res.status(status).json({ message: `${duplicateField} must be unique.` });
  }

  if (error.name === "ValidationError") {
    const firstMessage = Object.values(error.errors || {})[0]?.message;
    return res.status(status).json({ message: firstMessage || "Validation failed." });
  }

  if (error.name === "CastError") {
    return res.status(status).json({ message: "Invalid resource identifier." });
  }

  res.status(status).json({ message: error.message || "Server error." });
});

async function start() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Missing MONGODB_URI. Copy .env.example to .env and add your MongoDB Atlas URI.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  await seedDemoContent();

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
