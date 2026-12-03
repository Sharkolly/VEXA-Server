import { model, Schema } from "mongoose";

const orderSchema = new Schema(
  {
    customer: {
      type: Schema.Types.ObjectId,

      ref: "User",

      required: true,
    },

    deliveryDetails: {
      address: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      city: {
        type: String,
        required: true,
      },
      fullName: {
        type: String,
        required: true,
      },
      country: {
        type: String,
        // required: true
      },
      email: {
        type: String,
        required: true,
      },
      phone: {
        type: Number,
        required: true,
      },
    },

    items: [
      {
        product: {
          type: Schema.Types.ObjectId,

          ref: "Product",
        },

        vendor: {
          type: Schema.Types.ObjectId,
          ref: "Vendor",
        },

        category: String,
        subCategory: String,

        name: String,

        price: Number,

        quantity: Number,
      },
    ],

    total: {
      type: Number,

      required: true,
    },

    paymentReference: {
      type: String,

      unique: true,

      sparse: true,
    },

    paymentStatus: {
      type: String,

      enum: ["pending", "paid", "failed", "abandoned", "refunded"],

      default: "pending",
    },

    orderStatus: {
      type: String,

      enum: [
        "pending",
        "processing",
        "abandoned",
        "failed",
        "shipped",
        "delivered",
        "cancelled",
      ],

      default: "pending",
    },
  },
  {
    timestamps: true,
  },
);

const Order = model("Order", orderSchema);

export default Order;
