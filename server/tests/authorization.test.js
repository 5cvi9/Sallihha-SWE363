import { test } from "node:test";
import assert from "node:assert/strict";

import authorize from "../middleware/authorize.js";

function checkAuthorization(allowedRoles, user) {
    const middleware = authorize(...allowedRoles);

    let called = false;
    let error;

    middleware(
        { user },
        {},
        (err) => {
            called = true;
            error = err;
        }
    );

    assert.equal(called, true);

    return error;
}

test("Unauthenticated users are rejected", () => {
    const error = checkAuthorization(
        ["admin"],
        undefined
    );

    assert.equal(error.statusCode, 401);
    assert.equal(error.code, "AUTHENTICATION_REQUIRED");
});

test("Admin can access admin routes", () => {
    const error = checkAuthorization(
        ["admin"],
        { role: "admin" }
    );

    assert.equal(error, undefined);
});

test("Customer cannot access admin routes", () => {
    const error = checkAuthorization(
        ["admin"],
        { role: "customer" }
    );

    assert.equal(error.statusCode, 403);
    assert.equal(error.code, "FORBIDDEN");
});

test("Freelancer cannot access admin routes", () => {
    const error = checkAuthorization(
        ["admin"],
        { role: "freelancer" }
    );

    assert.equal(error.statusCode, 403);
    assert.equal(error.code, "FORBIDDEN");
});

test("Customer can access customer routes", () => {
    const error = checkAuthorization(
        ["customer"],
        { role: "customer" }
    );

    assert.equal(error, undefined);
});

test("Freelancer cannot access customer routes", () => {
    const error = checkAuthorization(
        ["customer"],
        { role: "freelancer" }
    );

    assert.equal(error.statusCode, 403);
});

test("Freelancer can access freelancer routes", () => {
    const error = checkAuthorization(
        ["freelancer"],
        { role: "freelancer" }
    );

    assert.equal(error, undefined);
});

test("Customer cannot access freelancer routes", () => {
    const error = checkAuthorization(
        ["freelancer"],
        { role: "customer" }
    );

    assert.equal(error.statusCode, 403);
});

test("Multiple allowed roles are supported", () => {
    for (const role of ["customer", "freelancer"]) {
        const error = checkAuthorization(
            ["customer", "freelancer"],
            { role }
        );

        assert.equal(error, undefined);
    }
});
