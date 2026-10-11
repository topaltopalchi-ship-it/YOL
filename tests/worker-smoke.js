import assert from "node:assert/strict";
import worker from "../worker/src/index.js";

function createDb() {
  return {
    async batch() { return []; },
    prepare(sql) {
      const query = {
        sql,
        values: [],
        bind(...values) { this.values = values; return this; },
        async all() { return { results: [] }; },
        async first() { return null; },
        async run() { return { success: true }; }
      };
      return query;
    }
  };
}

const env = {
  CORS_ORIGIN: "https://topaltopalchi-ship-it.github.io",
  ADMIN_TOKEN: "test-admin-token",
  AUTHOR_TOKEN: "test-author-token",
  DB: createDb()
};

const health = await worker.fetch(
  new Request("https://psychgame-api.test/api/health/"),
  env
);
assert.equal(health.status, 200, "health endpoint should accept a trailing slash");
assert.equal((await health.json()).ok, true);

const unauthorized = await worker.fetch(
  new Request("https://psychgame-api.test/api/patients/"),
  env
);
assert.equal(unauthorized.status, 401, "patient records must require admin authorization");

const authorized = await worker.fetch(
  new Request("https://psychgame-api.test/api/patients/?search=Ali", {
    headers: { Authorization: "Bearer test-admin-token" }
  }),
  env
);
assert.equal(authorized.status, 200, "authorized patient search should resolve the route");
assert.deepEqual((await authorized.json()).patients, []);

console.log("Worker smoke tests passed.");
