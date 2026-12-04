import mongoose from "mongoose";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";

import Category from "../models/Category.js";
import User from "../models/User.js";
import RepairRequest from "../models/RepairRequest.js";
import Offer from "../models/Offer.js";
import Review from "../models/Review.js";
import Report from "../models/Report.js";

const models = [
    Category,
    User,
    RepairRequest,
    Offer,
    Review,
    Report,
];

const testId = new mongoose.Types.ObjectId();
const testName = `Test-${testId}`;

const categoryId = new mongoose.Types.ObjectId();
const customerId = new mongoose.Types.ObjectId();
const freelancerId = new mongoose.Types.ObjectId();
const requestId = new mongoose.Types.ObjectId();

before(async () => {
    await mongoose.connect(
        `mongodb://127.0.0.1:${process.env.TEST_DB_PORT || "27017"}/sallihha_test`
    );

    await Promise.all(
        models.map((model) => model.init())
    );
});

after(async () => {
    if (mongoose.connection.readyState === 1) {
        await Category.deleteMany({ _id: categoryId });
        await User.deleteMany({ _id: customerId });
        await Offer.deleteMany({ requestId });
        await Review.deleteMany({ requestId });
    }

    await mongoose.disconnect();
});

test("Category rejects an empty name", async () => {
    const category = new Category({ name: "" });

    await assert.rejects(
        category.validate(),
        { name: "ValidationError" }
    );
});

test("Category names are case-insensitively unique", async () => {
    await Category.create({
        _id: categoryId,
        name: testName,
    });

    await assert.rejects(
        Category.create({
            name: testName.toUpperCase(),
        }),
        { code: 11000 }
    );
});

test("User rejects an invalid email", async () => {
    const user = new User({
        name: "Test Customer",
        email: "invalid-email",
        phone: "0500000000",
        passwordHash: "test-only-placeholder",
        role: "customer",
    });

    await assert.rejects(
        user.validate(),
        { name: "ValidationError" }
    );
});

test("Freelancer requires at least one category", async () => {
    const user = new User({
        name: "Test Freelancer",
        email: "freelancer@example.com",
        phone: "0500000000",
        passwordHash: "test-only-placeholder",
        role: "freelancer",
        categoryIds: [],
    });

    await assert.rejects(
        user.validate(),
        { name: "ValidationError" }
    );
});

test("Duplicate user emails are rejected", async () => {
    const data = {
        name: "Test Customer",
        email: `${testId}@example.com`,
        phone: "0500000000",
        passwordHash: "test-only-placeholder",
        role: "customer",
    };

    await User.create({
        ...data,
        _id: customerId,
    });

    await assert.rejects(
        User.create(data),
        { code: 11000 }
    );
});

test("Repair request requires a valid description", async () => {
    const request = new RepairRequest({
        customerId,
        categoryId,
        title: "Broken phone",
        description: "Too short",
        photos: ["test-photo.jpg"],
    });

    await assert.rejects(
        request.validate(),
        { name: "ValidationError" }
    );
});

test("Repair request requires at least one photo", async () => {
    const request = new RepairRequest({
        customerId,
        categoryId,
        title: "Broken phone",
        description: "The phone screen is completely broken.",
        photos: [],
    });

    await assert.rejects(
        request.validate(),
        { name: "ValidationError" }
    );
});

test("Offer rejects a negative price", async () => {
    const offer = new Offer({
        requestId,
        freelancerId,
        price: -100,
    });

    await assert.rejects(
        offer.validate(),
        { name: "ValidationError" }
    );
});

test("Duplicate pending offers are rejected", async () => {
    const data = {
        requestId,
        freelancerId,
        price: 150,
        status: "Pending",
    };

    await Offer.create(data);

    await assert.rejects(
        Offer.create(data),
        { code: 11000 }
    );
});

test("Rejected offers can be resubmitted", async () => {
    await Offer.updateOne(
        { requestId, freelancerId, status: "Pending" },
        { $set: { status: "Rejected" } }
    );

    const offer = await Offer.create({
        requestId,
        freelancerId,
        price: 120,
    });

    assert.equal(offer.status, "Pending");
});

test("Only one accepted offer per request is allowed", async () => {
    await Offer.create({
        requestId,
        freelancerId,
        price: 150,
        status: "Accepted",
    });

    await assert.rejects(
        Offer.create({
            requestId,
            freelancerId: new mongoose.Types.ObjectId(),
            price: 200,
            status: "Accepted",
        }),
        { code: 11000 }
    );
});

test("Review rejects ratings outside 1 to 5", async () => {
    const review = new Review({
        requestId,
        customerId,
        freelancerId,
        rating: 6,
    });

    await assert.rejects(
        review.validate(),
        { name: "ValidationError" }
    );
});

test("Only one review per repair is allowed", async () => {
    const data = {
        requestId,
        customerId,
        freelancerId,
        rating: 5,
        text: "Excellent service.",
    };

    await Review.create(data);

    await assert.rejects(
        Review.create(data),
        { code: 11000 }
    );
});

test("Report rejects an invalid reason", async () => {
    const report = new Report({
        reporterId: customerId,
        targetType: "user",
        targetId: freelancerId,
        reason: "Invalid reason",
        description: "This is a test report description.",
    });

    await assert.rejects(
        report.validate(),
        { name: "ValidationError" }
    );
});
