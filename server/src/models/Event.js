import mongoose from "mongoose";

const tierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: 1,
    },
    soldQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    heldQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxPerOrder: {
      type: Number,
      default: 5,
      min: 1,
      max: 20,
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

tierSchema.virtual("availableQuantity").get(function () {
  return Math.max(0, this.totalQuantity - this.soldQuantity - this.heldQuantity);
});

const eventSchema = new mongoose.Schema(
  {
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4000,
    },
    category: {
      type: String,
      enum: ["Tech", "Music", "Workshop", "Conference", "Sports", "Comedy", "Other"],
      default: "Tech",
      index: true,
    },
    bannerUrl: {
      type: String,
      trim: true,
      default: "",
    },
    venue: {
      name: { type: String, required: true, trim: true, maxlength: 120 },
      address: { type: String, required: true, trim: true, maxlength: 250 },
      city: { type: String, required: true, trim: true, maxlength: 80, index: true },
    },
    startDate: {
      type: Date,
      required: true,
      index: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "CANCELLED"],
      default: "PUBLISHED",
      index: true,
    },
    tiers: {
      type: [tierSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: "At least one ticket tier is required",
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

eventSchema.virtual("minPrice").get(function () {
  if (!this.tiers?.length) return 0;
  return Math.min(...this.tiers.map((t) => t.price));
});

eventSchema.virtual("totalCapacity").get(function () {
  if (!this.tiers?.length) return 0;
  return this.tiers.reduce((sum, t) => sum + t.totalQuantity, 0);
});

eventSchema.virtual("totalSold").get(function () {
  if (!this.tiers?.length) return 0;
  return this.tiers.reduce((sum, t) => sum + t.soldQuantity, 0);
});

export const Event = mongoose.model("Event", eventSchema);