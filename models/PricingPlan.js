const mongoose = require("mongoose");

const pricingPlanSchema = new mongoose.Schema(
  {
    groupKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    groupLabel: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    packageType: {
      type: String,
      trim: true,
      default: "",
    },
    price: {
      type: String,
      required: true,
      trim: true,
    },
    priceNote: {
      type: String,
      trim: true,
      default: "",
    },
    features: {
      type: [String],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
    },
    active: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    ctaLabel: {
      type: String,
      trim: true,
      default: "Book This",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PricingPlan", pricingPlanSchema);
