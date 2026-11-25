import Product from "../models/Product";

export const getProductsFromDB = async () => {
  //   const categories = [
  //   "electronics",
  //   "fashion",
  //   "beauty-health",
  //   "home-kitchen",
  //   "automobile",
  //   "sports-outdoors",
  //   "books-education",
  //   "baby-products",
  //   "groceries",
  //   "pet-supplies",
  //   "industrial-tools",
  //   "office-supplies",
  //   "gaming",
  //   "musical-instruments",
  //   "arts-crafts"
  // ]

  const allSubCategories = [
    "phones",
    "laptops",
    "tablets",
    "desktop-computers",
    "monitors",
    "printers",
    "cameras",
    "televisions",
    "headphones",
    "speakers",
    "smart-watches",
    "accessories",
    "mens-clothing",
    "womens-clothing",
    "kids-clothing",
    "shoes",
    "bags",
    "watches",
    "jewelry",
    "sunglasses",
    "sportswear",
    "traditional-wear",
    "skincare",
    "haircare",
    "makeup",
    "perfumes",
    "personal-care",
    "health-supplements",
    "oral-care",
    "furniture",
    "kitchen-appliances",
    "cookware",
    "home-decor",
    "bedding",
    "lighting",
    "storage",
    "cleaning-supplies",
    "cars",
    "motorcycles",
    "car-parts",
    "tyres",
    "car-electronics",
    "car-care",
    "accessories",
    "fitness-equipment",
    "football",
    "basketball",
    "cycling",
    "camping",
    "swimming",
    "outdoor-gear",
    "academic-books",
    "novels",
    "children-books",
    "e-books",
    "stationery",
    "baby-clothing",
    "diapers",
    "baby-food",
    "baby-toys",
    "baby-gear",
    "food-items",
    "beverages",
    "snacks",
    "cooking-ingredients",
    "frozen-foods",
    "dog-supplies",
    "cat-supplies",
    "pet-food",
    "pet-toys",
    "pet-grooming",
    "power-tools",
    "hand-tools",
    "safety-equipment",
    "generators",
    "electrical-supplies",
    "office-furniture",
    "stationery",
    "printers",
    "office-electronics",
    "playstation",
    "xbox",
    "nintendo",
    "video-games",
    "gaming-accessories",
    "guitars",
    "keyboards",
    "drums",
    "microphones",
    "studio-equipment",
    "painting",
    "drawing",
    "craft-materials",
    "diy-kits",
  ];
  const shuffledCategories = [...allSubCategories].sort(
    () => Math.random() - 0.5,
  );

  for (let i = shuffledCategories.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledCategories[i], shuffledCategories[j]] = [
      shuffledCategories[j],
      shuffledCategories[i],
    ];
  }

  const data = await Promise.all(
    shuffledCategories.map(async (subCategory) => {
      const products = await Product.aggregate([
        {
          $match: {
            subCategory,
            disabled: false,
            stock: {
              $in: ["in_stock", "low_stock"],
            },
          },
        },
        { $sample: { size: 8 } },
      ]);
      return {
        subCategory,
        products,
      };
    }),
  );

  return data;
};

export const getCategory = async () => {
  const subCategories = await Product.distinct("subCategory");
  return subCategories;
};

export const getAllProductsFromDB = async () => {
  // const product = await Product.find().limit(15);
  const product = await Product.aggregate([
    {
      $sample: {
        size: 15,
      },
    },
    {
      $project: {
        name: 1,
        price: 1,
        description: 1,
        stock: 1,
        category: 1,
        subCategory: 1,
        brand: 1,
        discount: 1,
        createdAt: 1,
        images: 1,
        slug: 1,
      },
    },
  ]);
  return product;
};

export const getProductSlug = async (
  slug: string,
  category: string,
  subCategory: string,
  id: string,
) => {
  const product = await Product.findOne({
    slug,
    category,
    subCategory,
    _id: id,
  });
  // console.log(product);
  return product;
};

// export const searchProduct = async (search: string) => {
//   // const product = await Product.find({
//   //   name: { $options: "i", $regex: search },
//   // }).limit(15);

//   // return { product };
// };
export const searchProduct = async (
  product: string,
  page: number = 1,
  limit: number = 4,
) => {
  try {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.max(1, Number(limit) || 4);

    const skip = (currentPage - 1) * pageLimit;

    // Use ONE filter for both queries
    // const filter: any = {
    //   vendor: vendorId,
    // };

    // if (product?.trim()) {
    //   filter.name = {
    //     $regex: product.trim(),
    //     $options: "i",
    //   };
    // }

    const [products, totalProducts] = await Promise.all([
      Product.find({
        name: {
          $regex: product.trim(),
          $options: "i",
        },
      })
        .select(
          "name price description category subCategory brand discount createdAt images slug stock",
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageLimit),

      Product.countDocuments({
        name: {
          $regex: product.trim(),
          $options: "i",
        },
      }),
    ]);

    return {
      products,
      currentPage,
      totalPages: Math.ceil(totalProducts / pageLimit),
      totalProducts,
    };
  } catch (error) {
    console.error("Error fetching product by vendor:", error);
    throw new Error("Error fetching product by vendor");
  }
};

export const relatedCategory = async (category: string) => {
  // const product = await Product.find({ category }).limit(4);

  const product = await Product.aggregate([
    { $match: { category } },
    { $sample: { size: 4 } },
    {
      $project: {
        name: 1,
        price: 1,
        description: 1,
        images: 1,
        subCategory: 1,
        slug: 1,
        category: 1,
        brand: 1,
        stock: 1,
        discount: 1,
        createdAt: 1,
      },
    },
  ]);
  return product;
};

export const GetHomeProduct = async () => {
  const product = await Product.aggregate([
    {
      $sample: {
        size: 4,
      },
    },
    {
      $project: {
        name: 1,
        price: 1,
        description: 1,
        category: 1,
        subCategory: 1,
        brand: 1,
        discount: 1,
        createdAt: 1,
        images: 1,
        slug: 1,
      },
    },
  ]);

  // const categories = await Product.distinct("category");

  // const shuffled = categories.sort(() => Math.random() - 0.5);

  // const randomCategories = shuffled.slice(0, 4);

  // const product = await Product.find({
  //   category: { $in: randomCategories },
  // });

  return product;
};

// export const totalProduct = async  (skip: number, limit: number)  => {

//     const totalProducts = await Product.countDocuments();

//     const products = await Product.find()
//       .skip(skip)
//       .limit(limit)
//       .sort({ createdAt: -1 });

//     return {totalProducts, products}
// }

export const searchCategory = async (
  category: string,
  page: number = 1,
  limit: number = 15,
) => {
  const skip = (page - 1) * limit;
  const availableStock = ["in_stock", "low_stock", 'out_of_stock'] as const;

  const filter = 
    category === "all"
      ? { 
        // disabled: false, 
        stock: { $in: availableStock } }
      : {
          subCategory: category,
          // disabled: false,
          stock: { $in: availableStock },
        };

  const [products, totalProducts] = await Promise.all([
    Product.find(filter)
      .select(
        "name price description category subCategory brand discount createdAt images slug stock",
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Product.countDocuments(filter),
  ]);

  return {
    products,
    currentPage: page,
    totalPages: Math.ceil(totalProducts / limit),
    totalProducts,
  };
};
