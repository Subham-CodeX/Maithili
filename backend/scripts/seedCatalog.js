import "dotenv/config";

import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Category from "../models/Category.js";
import Subcategory from "../models/Subcategory.js";

import {
  createSlug,
} from "../utils/slugUtils.js";

const catalog = [
  {
    name: "Sarees",

    nameBn: "শাড়ি",

    description:
      "Discover traditional and contemporary Indian sarees.",

    subcategories: [
      ["Banarasi", "বেনারসি"],

      ["Jamdani", "জামদানি"],

      ["Tant", "তাঁত"],

      ["Baluchari", "বালুচরী"],

      ["Silk", "সিল্ক"],

      ["Cotton", "সুতি"],

      ["Kanjivaram", "কাঞ্জিভরম"],

      ["Tussar", "তসর"],

      ["Organza", "অর্গানজা"],

      ["Georgette", "জর্জেট"],
    ],
  },

  {
    name: "Blouses",

    nameBn: "ব্লাউজ",

    description:
      "Elegant blouses for traditional and modern sarees.",

    subcategories: [
      ["Designer Blouses", "ডিজাইনার ব্লাউজ"],

      ["Readymade Blouses", "রেডিমেড ব্লাউজ"],

      ["Embroidered Blouses", "এমব্রয়ডারি ব্লাউজ"],

      ["Silk Blouses", "সিল্ক ব্লাউজ"],

      ["Cotton Blouses", "সুতি ব্লাউজ"],
    ],
  },

  {
    name: "Ethnic Wear",

    nameBn: "ঐতিহ্যবাহী পোশাক",

    description:
      "Beautiful ethnic fashion for every occasion.",

    subcategories: [
      ["Kurtis", "কুর্তি"],

      ["Salwar Suits", "সালোয়ার স্যুট"],

      ["Lehenga", "লেহেঙ্গা"],

      ["Dupattas", "দুপাট্টা"],
    ],
  },

  {
    name: "Jewellery",

    nameBn: "গয়না",

    description:
      "Traditional jewellery and elegant ornaments.",

    subcategories: [
      ["Earrings", "কানের দুল"],

      ["Necklaces", "হার"],

      ["Bangles", "চুড়ি"],

      ["Rings", "আংটি"],

      ["Bridal Jewellery", "বিয়ের গয়না"],
    ],
  },

  {
    name: "Accessories",

    nameBn: "সাজসজ্জার সামগ্রী",

    description:
      "Complete your traditional look with accessories.",

    subcategories: [
      ["Potli Bags", "পটলি ব্যাগ"],

      ["Handbags", "হ্যান্ডব্যাগ"],

      ["Hair Accessories", "চুলের সাজসজ্জা"],

      ["Bindis", "টিপ"],
    ],
  },

  {
    name: "Bridal Collection",

    nameBn: "বিবাহের সংগ্রহ",

    description:
      "Special collections for weddings and bridal occasions.",

    subcategories: [
      ["Bridal Sarees", "বিয়ের শাড়ি"],

      ["Wedding Wear", "বিয়ের পোশাক"],

      ["Bridal Sets", "ব্রাইডাল সেট"],
    ],
  },
];

const seedCatalog = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is missing"
      );
    }

    await connectDB();

    await Promise.all([
      Category.init(),

      Subcategory.init(),
    ]);

    let createdCategories = 0;

    let createdSubcategories = 0;

    for (
      const [index, item]
      of catalog.entries()
    ) {
      const slug = createSlug(item.name);

      const categoryResult =
        await Category.updateOne(
          {
            slug,
          },

          {
            

            $setOnInsert: {
              name: item.name,

              nameBn: item.nameBn,

              slug,

              description: item.description,

              isActive: true,

              isFeatured: index < 4,

              displayOrder: index + 1,

              createdAt: new Date(),

              updatedAt: new Date(),
            },
          },

          {
            upsert: true,

            runValidators: true,

            timestamps: false,
          }
        );

      if (categoryResult.upsertedCount) {
        createdCategories++;
      }

      const category =
        await Category.findOne({
          slug,
        });

      console.log(
        `Category ready: ${category.name}`
      );

      for (
        const [subIndex, subItem]
        of item.subcategories.entries()
      ) {
        const [name, nameBn] = subItem;

        const subSlug = createSlug(name);

        const result =
          await Subcategory.updateOne(
            {
              category: category._id,

              slug: subSlug,
            },

            {

              $setOnInsert: {
                category: category._id,

                name,

                nameBn,

                slug: subSlug,

                isActive: true,

                displayOrder: subIndex + 1,

                createdAt: new Date(),

                updatedAt: new Date(),
              },
            },

            {
              upsert: true,

              runValidators: true,

              timestamps: false,
            }
          );

        if (result.upsertedCount) {
          createdSubcategories++;
        }

        console.log(
          `  - ${name}`
        );
      }
    }

    console.log(
      "========================================"
    );

    console.log(
      "MAITHILI CATALOG SEED COMPLETED"
    );

    console.log(
      `New categories: ${createdCategories}`
    );

    console.log(
      `New subcategories: ${createdSubcategories}`
    );

    console.log(
      "========================================"
    );
  } catch (error) {
    console.error(
      "Catalog seed failed:",

      error.message
    );

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedCatalog();