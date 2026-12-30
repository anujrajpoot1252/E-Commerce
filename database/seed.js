/**
 * ShopEase - MongoDB Catalog & User Seeder
 * Usage:
 *   node database/seed.js
 *   (or from backend/: npm run seed)
 */

const path = require("path");

function requireBackendDep(name) {
  try {
    return require(name);
  } catch (err) {
    return require(path.resolve(__dirname, "../backend/node_modules", name));
  }
}

const dotenv = requireBackendDep("dotenv");
const mongoose = requireBackendDep("mongoose");
const bcrypt = requireBackendDep("bcryptjs");

dotenv.config({ path: path.resolve(__dirname, "../backend/.env") });

const connectDB = require("../backend/config/db");
const User = require("../backend/models/User");
const Category = require("../backend/models/Category");
const Product = require("../backend/models/Product");

const categories = [
  {
    name: "Electronics",
    slug: "electronics",
    description: "Audio gear, wearables, and desk peripherals.",
    image: "images/cat-electronics.svg",
    isActive: true,
  },
  {
    name: "Fashion",
    slug: "fashion",
    description: "Everyday apparel and outerwear essentials.",
    image: "images/cat-fashion.svg",
    isActive: true,
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Bags, wallets, and daily carry items.",
    image: "images/cat-accessories.svg",
    isActive: true,
  },
  {
    name: "Footwear",
    slug: "footwear",
    description: "Running shoes and casual sneakers.",
    image: "images/cat-footwear.svg",
    isActive: true,
  },
];

const products = [
  {
    name: "Wireless Noise-Cancelling Headphones",
    description:
      "Over-ear Bluetooth 5.3 headphones with active noise cancellation, 35-hour battery life, and USB-C fast charging.",
    price: 2499,
    category: "Electronics",
    stock: 12,
    image: "images/products/headphones.jpg",
  },
  {
    name: "Smart Fitness Watch",
    description:
      "AMOLED fitness tracker with continuous heart-rate monitoring, sleep insights, and 5ATM water resistance.",
    price: 2999,
    category: "Electronics",
    stock: 8,
    image: "images/products/smartwatch.jpg",
  },
  {
    name: "RGB Gaming Mouse",
    description:
      "Lightweight 65g wired optical mouse with 12,000 DPI sensor, programmable buttons, and braided cable.",
    price: 899,
    category: "Electronics",
    stock: 15,
    image: "images/products/gaming-mouse.jpg",
  },
  {
    name: "Mechanical Keyboard 75%",
    description:
      "Compact tactile mechanical keyboard with hot-swappable switches, PBT keycaps, and aluminum top frame.",
    price: 3499,
    category: "Electronics",
    stock: 6,
    image: "images/products/keyboard.jpg",
  },
  {
    name: "Casual Cotton T-Shirt",
    description:
      "220 GSM combed ring-spun cotton crew-neck tee in a relaxed tailored fit for daily wear.",
    price: 499,
    category: "Fashion",
    stock: 25,
    image: "images/products/tshirt.jpg",
  },
  {
    name: "Slim Fit Denim Jacket",
    description:
      "Mid-wash stretch denim trucker jacket with metal shank buttons and reinforced chest pockets.",
    price: 1899,
    category: "Fashion",
    stock: 10,
    image: "images/products/denim-jacket.jpg",
  },
  {
    name: "Everyday Chino Trousers",
    description:
      "Breathable cotton-twill tapered chinos with concealed coin pocket and wrinkle-resistant finish.",
    price: 1299,
    category: "Fashion",
    stock: 14,
    image: "images/products/chinos.jpg",
  },
  {
    name: "Minimalist Leather Wallet",
    description:
      "Full-grain bifold wallet with RFID-shielded lining, six card slots, and slim cash sleeve.",
    price: 799,
    category: "Accessories",
    stock: 20,
    image: "images/products/wallet.jpg",
  },
  {
    name: "Polarized Classic Sunglasses",
    description:
      "Acetate frame sunglasses with UV400 polarized lenses and hard protective storage case.",
    price: 1199,
    category: "Accessories",
    stock: 11,
    image: "images/products/sunglasses.webp",
  },
  {
    name: "Canvas Laptop Backpack",
    description:
      "Water-repellent 22L commuter pack with padded 16-inch laptop compartment and luggage pass-through.",
    price: 1599,
    category: "Accessories",
    stock: 9,
    image: "images/products/backpack.webp",
  },
  {
    name: "Lightweight Running Shoes",
    description:
      "Engineered mesh upper with responsive EVA midsole cushioning built for daily road runs.",
    price: 2799,
    category: "Footwear",
    stock: 7,
    image: "images/products/running-shoes.webp",
  },
  {
    name: "Everyday Canvas Sneakers",
    description:
      "Low-top vulcanized rubber sole sneakers with cushioned insole and reinforced toe cap.",
    price: 1499,
    category: "Footwear",
    stock: 16,
    image: "images/products/sneakers.webp",
  },
];

async function seedDatabase() {
  try {
    await connectDB();

    await Category.deleteMany({});
    await Product.deleteMany({});

    const insertedCategories = await Category.insertMany(categories);
    const insertedProducts = await Product.insertMany(products);

    const ownerPassword = await bcrypt.hash("Owner@123", 10);
    const adminPassword = await bcrypt.hash("Admin@123", 10);
    const userPassword = await bcrypt.hash("User@123", 10);

    await User.findOneAndUpdate(
      { email: "owner@shopease.com" },
      {
        name: "ShopEase Owner",
        email: "owner@shopease.com",
        password: ownerPassword,
        role: "owner",
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: "admin@shopease.com" },
      {
        name: "ShopEase Admin",
        email: "admin@shopease.com",
        password: adminPassword,
        role: "admin",
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: "user@shopease.com" },
      {
        name: "Demo Customer",
        email: "user@shopease.com",
        password: userPassword,
        role: "customer",
      },
      { upsert: true, new: true }
    );

    console.log(`Categories inserted: ${insertedCategories.length}`);
    console.log(`Products inserted: ${insertedProducts.length}`);
    console.log("Test accounts ready: owner@shopease.com / Owner@123, admin@shopease.com / Admin@123, user@shopease.com / User@123");
    console.log("Database seeding completed.");
  } catch (error) {
    console.error("Database seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDatabase();
