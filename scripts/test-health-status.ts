/** Run: npm run test:health-status. Account row and Health screen agree on "connected". */
import assert from "node:assert/strict";
import { healthConnected } from "../apps/mobile/src/health/status";

assert.equal(healthConnected("granted", false), true); // allowed, nothing synced yet
assert.equal(healthConnected("needed", true), true); // synced before, permission now off
assert.equal(healthConnected(null, true), true); // still checking, account has data
assert.equal(healthConnected("needed", false), false);
assert.equal(healthConnected("unavailable", true), false);
assert.equal(healthConnected("needs_install", true), false);
console.log("health-status: ok");
