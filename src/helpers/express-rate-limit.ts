import rateLimit from "express-rate-limit";

export const Authlimiter = rateLimit({
  windowMs: 3 * 60 * 1000,

  limit: 15,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 3 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});
export const Vendorlimiter = rateLimit({
  windowMs: 30 * 60 * 1000,

  limit: 40,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 10 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});

export const GeneralProductlimiter = rateLimit({
  windowMs: 5 * 60 * 1000,

  limit: 30,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 15 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});
export const VendorPostAndDeleteProductlimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 15,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 15 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});
export const VendorBankNamelimiter = rateLimit({
  windowMs: 1 * 60 * 1000,

  limit: 20,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 1 minute. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});

export const SearchProductlimiter = rateLimit({
  windowMs: 5 * 60 * 1000,

  limit: 50,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 5 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});
export const VendorProductlimiter = rateLimit({
  windowMs: 10 * 60 * 1000,

  limit: 100,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 10 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});
export const PaymentProductlimiter = rateLimit({
  windowMs: 5 * 60 * 1000,

  limit: 10,

  message: {
    success: false,
    message: "Too many requests. Please try again later after 5 minutes. ",
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,
});
