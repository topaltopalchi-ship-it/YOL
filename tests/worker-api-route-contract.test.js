import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../workers/yol-api/src/index.js", import.meta.url), "utf8");
const expected = [
  ['GET', '/api/health'],
  ['POST', '/api/auth/login'],
  ['POST', '/api/auth/logout'],
  ['GET', '/api/auth/me'],
  ['POST', '/api/clinicians'],
  ['GET', '/api/clinicians'],
  ['PATCH', '/api/clinicians/:username'],
  ['GET', '/api/audit'],
  ['POST', '/api/sessions'],
  ['GET', '/api/sessions'],
  ['GET', '/api/sessions/:id'],
  ['POST', '/api/patients'],
  ['GET', '/api/patients'],
  ['PATCH', '/api/patients/:code/assignment']
];

// Contract-level guard only; runtime authorization and DB behavior require Worker integration tests.
for (const [method, route] of expected) {
  const path = route
    .replace('/:username', '/')
    .replace('/:id', '/')
    .replace('/:code', '/');
  assert.ok(source.includes(`request.method === "${method}"`), `Missing method handler for ${route}`);
  if (route.includes('/:')) {
    const prefix = path.slice(0, path.lastIndexOf('/') + 1);
    assert.ok(source.includes(`url.pathname.startsWith("${prefix}")`), `Missing path handler for ${route}`);
  } else {
    assert.ok(source.includes(`url.pathname === "${route}"`), `Missing route ${route}`);
  }
}
assert.ok(source.includes('env.AUTHOR_TOKEN'), 'Session ingestion must require AUTHOR_TOKEN');
assert.ok(source.includes('auth.authenticate(request)'), 'Clinician/patient routes must authenticate');
assert.ok(source.includes('patient_assignments'), 'Patient assignment isolation must be enforced');
console.log(`Worker route contract verified: ${expected.length} routes`);
