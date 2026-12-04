
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

import { connectDB } from "../config/db.js";
import Category from "../models/Category.js";
import User from "../models/User.js";

const categories = [
    { name: "Phones", active: true },
    { name: "Laptops", active: true },
    { name: "Tablets", active: true },
    { name: "Smartwatches", active: true },
    { name: "Gaming Consoles", active: true },
    { name: "Headphones & Audio", active: false },
];

const BCRYPT_ROUNDS = 12;

function validatePassword(password) {
    return (
        typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password, "utf8") <= 72 &&
        /[A-Za-z]/.test(password) &&
        /[0-9]/.test(password)
    );
}

async function seedDatabase() {
    try {
        const passwords = {
            admin: process.env.SEED_ADMIN_PASSWORD,
            customer: process.env.SEED_CUSTOMER_PASSWORD,
            freelancer: process.env.SEED_FREELANCER_PASSWORD,
        };

        for (const [role, password] of Object.entries(passwords)) {
            if (!validatePassword(password)) {
                throw new Error(
                    `Missing or invalid seed password for ${role}.`
                );
            }
        }

        if (new Set(Object.values(passwords)).size !== 3) {
            throw new Error("Seed passwords must be different.");
        }

        await connectDB();

        const isLocalDatabase =
            mongoose.connection.host === "127.0.0.1" &&
            mongoose.connection.name === "sallihha";

        const isAllowedProduction =
            process.env.NODE_ENV === "production" &&
            process.env.ALLOW_PRODUCTION_SEED === "true" &&
            mongoose.connection.name === "sallihha_production";

        if (!isLocalDatabase && !isAllowedProduction) {
            throw new Error(
                "Seeding is not allowed for this database."
            );
        }

        await Promise.all([
            Category.init(),
            User.init(),
        ]);

        // Seed repair categories.
        for (const category of categories) {
            await Category.updateOne(
                { name: category.name },
                { $setOnInsert: category },
                {
                    upsert: true,
                    runValidators: true,
                    collation: { locale: "en", strength: 2 },
                }
            );
        }

        console.log("Repair categories seeded successfully.");

        const activeCategories = await Category.find({
            active: true,
        });

        if (activeCategories.length === 0) {
            throw new Error("No active repair categories found.");
        }

        // Seed development accounts.
        const accounts = [
            {
                name: "Sallihha Admin",
                email: "admin@sallihha.sa",
                phone: "0500000001",
                role: "admin",
                status: "Active",
            },
            {
                name: "Demo Customer",
                email: "customer@sallihha.sa",
                phone: "0500000002",
                role: "customer",
                status: "Active",
            },
            {
                name: "Demo Freelancer",
                email: "freelancer@sallihha.sa",
                phone: "0500000003",
                role: "freelancer",
                status: "Active",
                categoryIds: activeCategories.map(
                    (category) => category._id
                ),
                bio: "Electronic device repair specialist.",
                city: "Dhahran",
            },
        ];

        for (const account of accounts) {
            const existing = await User.findOne({
                email: account.email,
            });

            if (existing) {
                console.log(`${account.role}: already exists`);
                continue;
            }

            const passwordHash = await bcrypt.hash(
                passwords[account.role],
                BCRYPT_ROUNDS
            );

            await User.create({
                ...account,
                passwordHash,
            });

            console.log(`${account.role}: created successfully`);
        }

        console.log("Database seeding completed successfully.");
    } catch (error) {
        console.error("Database seeding failed:", error.name);

        if (error.name === "Error") {
            console.error(error.message);
        }

        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedDatabase();
