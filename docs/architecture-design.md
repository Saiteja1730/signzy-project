# Low-Code API Orchestration Platform — Architecture & Design

## Step 2 — High-level architecture

The system follows **Clean Architecture**: dependencies point inward, toward the engine/domain, never outward toward frameworks. Express, Mongoose, and Axios are all replaceable details plugged in at the edges.

Four layers, top to bottom:

1. **Presentation layer** — `routes/`, `controllers/`, `middlewares/`
   Owns HTTP concerns only: parsing requests, calling one service method, shaping the HTTP response, and cross-cutting concerns (auth, request-id injection, error translation).

2. **Application layer** — `services/`
   Orchestrates a use case end-to-end: "handle an incoming call to a dynamic endpoint." Loads the matching workflow config, hands it and the request to the engine, persists execution logs, and returns a result to the controller. No HTTP-specific code lives here — this layer could be reused by a CLI or a queue consumer.

3. **Domain / engine layer** — `engine/`, `executors/`, `validators/`, `transformers/`
   The heart of the platform. The engine knows nothing about Express, Mongo, or any specific vendor. It only knows: "given a config and a context, run a list of steps." Each step type (API_CALL, CONDITION, TRANSFORM, MERGE, RETURN, LOG, WAIT) has its own executor implementing a common interface — this is the Strategy/Command pattern the assignment asks for.

4. **Infrastructure layer** — `repositories/`, `models/`, `utils/` (http client, logger)
   Talks to MongoDB (via Mongoose models + repositories) and to vendor APIs (via an Axios wrapper). Everything here implements an interface the domain layer depends on — so Mongo could be swapped for Postgres, or Axios for `fetch`, without touching the engine.

Request flow in one line:

`Route → Middleware → Controller (thin) → WorkflowService → Engine → StepExecutors → VendorClient/Repository → back up through the same chain → standardized JSON response`

The critical design decision: **the engine is generic and config-driven**. It never contains `if endpoint === '/verify-pan'`. It only ever does `for (step of config.steps) { executor = factory.get(step.type); context = await executor.execute(context, step) }`. Adding a new business workflow means inserting a new document in MongoDB — zero code changes, zero redeploys.

---

## Step 3 — Why each folder exists

```
src/
  config/          Environment/app configuration (DB URI, port, JWT secret, log level).
                    Single source of truth for "how this app is configured to run" —
                    distinct from "workflow configuration" (which is data, in MongoDB).

  routes/           Express Router definitions only. Maps HTTP verb + path → controller
                    method. One dynamic catch-all route (`/api/*`) resolves the matching
                    workflow config at runtime — routes are NOT created per workflow.

  controllers/      Thin adapters: extract req.body/params, call a service, send res.json.
                    No business logic, no validation logic, no orchestration logic here.
                    This is what keeps controllers "very thin" per the requirement.

  middlewares/      Cross-cutting HTTP concerns: requestId generation, auth (JWT/API key),
                    centralized error handler, request logging.

  models/            Mongoose schemas: WorkflowConfig, VendorConfig, ExecutionLog.
                    Pure data shape definitions — no query logic.

  repositories/     Data access, one class per model (WorkflowRepository,
                    ExecutionLogRepository). Services depend on repository interfaces,
                    never on Mongoose models directly — this is the Repository Pattern,
                    and it's what lets us swap MongoDB later without touching services.

  services/         Use-case orchestration (WorkflowService, ExecutionLogService,
                    AiWorkflowGeneratorService). Coordinates repositories + engine.
                    No Express objects (req/res) ever passed in — keeps this layer
                    framework-agnostic and unit-testable.

  engine/            The WorkflowEngine itself: iterates config.steps, resolves each
                    step's executor via a factory/registry, builds and threads the
                    ExecutionContext, applies retry/error policy.

  executors/         One file per step type (ApiCallExecutor, ConditionExecutor,
                    TransformExecutor, MergeExecutor, ReturnExecutor, LogExecutor,
                    WaitExecutor), each implementing execute(context, stepConfig).
                    New step type = new file + one registry entry. Nothing else changes
                    (Open/Closed Principle).

  validators/        Request-payload validation against a workflow's `validation` block
                    (required fields, types, regex, etc.), independent of any specific
                    workflow.

  transformers/      Generic field-mapping/templating engine used by both request mapping
                    (client → vendor) and response mapping (vendor → client). One engine,
                    reused everywhere mapping is needed.

  utils/             Cross-cutting helpers: HttpClient (Axios wrapper with timeout/retry
                    hooks), logger (Winston/pino instance), safe expression evaluator for
                    conditions, ApiError class, LlmClient (wrapper around Gemini SDK).

  logs/              Runtime log file output (if file-based logging is enabled). Not
                    application code.

  configs/           Sample workflow configuration JSON files used for seeding/demoing
                    (verify-pan.json, aadhaar-kyc.json, document-verification.json).
```

**Rule enforced by this layout:** a `controller` can only ever import a `service`. A `service` can only import `repositories` and `engine`. The `engine` can only import `executors`, `validators`, `transformers`, and `utils`. Nothing reaches back upward. This is what makes the system testable in isolation at every layer.

---

## Step 4 — Database schema (Mongoose)

Three collections. Note: **vendors are stored separately from workflows** so the same vendor (e.g. "VendorA") can be reused across many workflows without duplicating base URL/auth config.

### `WorkflowConfig`
```js
{
  _id: ObjectId,
  name: String,            // "verify-pan"
  endpoint: String,        // "/verify-pan"  (unique, indexed)
  method: String,          // "POST" | "GET" | ...
  version: String,         // "v1"  (supports Versioned APIs bonus)
  isActive: Boolean,       // soft toggle without deleting
  validation: Object,      // JSON-schema-like rules, see Step 5
  steps: [Object],         // ordered array of step definitions, see Step 5
  response: Object,        // final response mapping template
  createdAt: Date,
  updatedAt: Date
}
```

### `VendorConfig`
```js
{
  _id: ObjectId,
  name: String,             // "VendorA"  (unique, indexed)
  baseUrl: String,
  authType: String,         // "none" | "apiKey" | "bearer" | "basic"
  authConfig: Object,       // { headerName, tokenEnvKey, ... }
  defaultHeaders: Object,
  timeoutMs: Number,
  retry: {
    maxAttempts: Number,
    backoffMs: Number,
    retryOn: [Number]        // HTTP status codes to retry on
  }
}
```

### `ExecutionLog`
```js
{
  _id: ObjectId,
  requestId: String,        // indexed, correlates a single client call
  workflowId: ObjectId,
  endpoint: String,
  overallStatus: String,    // "SUCCESS" | "FAILED" | "PARTIAL"
  startedAt: Date,
  finishedAt: Date,
  durationMs: Number,
  steps: [{
    stepName: String,
    type: String,
    status: String,         // "SUCCESS" | "FAILED" | "SKIPPED"
    startedAt: Date,
    durationMs: Number,
    error: String           // null if successful
  }],
  createdAt: Date
}
```

This directly satisfies the required log fields: Request ID, Workflow ID, Step Name, Execution Time, Status, Errors.

---

## Step 5 — Configuration schema (the heart of the "low-code" part)

A workflow config fully describes an endpoint. Full annotated shape:

```jsonc
{
  "name": "verify-pan",
  "endpoint": "/verify-pan",
  "method": "POST",
  "version": "v1",
  "isActive": true,

  "validation": {
    "pan": { "type": "string", "required": true, "pattern": "^[A-Z]{5}[0-9]{4}[A-Z]$" },
    "name": { "type": "string", "required": true }
  },

  "steps": [
    {
      "name": "callVendorA",
      "type": "API_CALL",
      "vendor": "VendorA",
      "path": "/pan/verify",
      "method": "POST",
      "requestMapping": {
        "pan_number": "{{request.body.pan}}",
        "full_name": "{{request.body.name}}"
      },
      "responseMapping": {
        "isValid": "{{response.body.status}}",
        "vendorRefId": "{{response.body.ref_id}}"
      },
      "retry": { "maxAttempts": 3, "backoffMs": 500 },
      "onError": "FAIL"          // "FAIL" | "CONTINUE"
    },
    {
      "name": "callVendorB",
      "type": "CONDITION",
      "condition": "steps.callVendorA.isValid === true",
      "then": [
        {
          "name": "fetchGst",
          "type": "API_CALL",
          "vendor": "VendorB",
          "path": "/gst/lookup",
          "requestMapping": { "pan": "{{request.body.pan}}" },
          "responseMapping": { "gstStatus": "{{response.body.status}}" }
        }
      ]
    },
    {
      "name": "mergeResults",
      "type": "MERGE",
      "sources": ["callVendorA", "fetchGst"]
    }
  ],

  "response": {
    "success": "{{steps.callVendorA.isValid}}",
    "panStatus": "{{steps.callVendorA.isValid}}",
    "gstStatus": "{{steps.fetchGst.gstStatus}}",
    "referenceId": "{{steps.callVendorA.vendorRefId}}"
  }
}
```

**Step types the engine must support:**

| Type | Purpose |
|---|---|
| `API_CALL` | Invoke a vendor via `HttpClient`, applying requestMapping before the call and responseMapping after. |
| `CONDITION` | Evaluate an expression against the context so far; execute a nested `steps`-style array only if true. |
| `TRANSFORM` | Pure data reshaping with no HTTP call — e.g. deriving a computed field. |
| `MERGE` | Combine named prior step outputs into one object. |
| `RETURN` | Short-circuit and return early (e.g. fail fast on invalid PAN). |
| `LOG` | Emit a custom log checkpoint mid-workflow. |
| `WAIT` | Fixed or config-driven delay — useful for polling vendors that process async. |

**Templating convention:** `{{request.body.X}}`, `{{response.body.X}}`, and `{{steps.<stepName>.<field>}}` are the three variable namespaces the transformer engine resolves. This one small templating grammar is what request mapping, response mapping, conditions, and the final `response` block all reuse — a single implementation, four use sites.

---

## Step 6 — Workflow engine design

**Interface every executor implements (Strategy/Command pattern):**
```js
class StepExecutor {
  async execute(context, stepConfig) { /* returns updated context */ }
}
```

**`StepExecutorFactory` / registry** — a plain object map, not a switch statement:
```js
const registry = {
  API_CALL: new ApiCallExecutor(httpClient, transformer),
  CONDITION: new ConditionExecutor(expressionEvaluator),
  TRANSFORM: new TransformExecutor(transformer),
  MERGE: new MergeExecutor(),
  RETURN: new ReturnExecutor(),
  LOG: new LogExecutor(logger),
  WAIT: new WaitExecutor(),
};
```
Adding a step type later (or the "plugin architecture" bonus) means registering one more entry — the engine loop never changes. This is the Open/Closed Principle in practice.

**`ExecutionContext`** — the object threaded through every step:
```js
{
  requestId, workflowId,
  request: { body, headers, params },
  steps: {},          // stepName -> that step's output, growing as execution proceeds
  errors: [],
  meta: { startedAt, timings: {} }
}
```
Every executor reads from `context.steps.*` and writes its own result back under `context.steps[stepConfig.name]`. This is exactly what lets `CONDITION` reference `steps.callVendorA.isValid` and `MERGE` pull from multiple named steps.

**Retry mechanism:** implemented as a decorator around `ApiCallExecutor` rather than baked into it — `RetryPolicy.execute(fn, {maxAttempts, backoffMs})` wraps the Axios call. Keeps retry logic reusable and testable independent of HTTP-calling logic.

**Condition evaluation:** never raw `eval()`. A small safe expression evaluator (a restricted subset — comparisons, `&&`/`||`, dot-path lookups against the context object) avoids arbitrary code execution from stored configuration, which matters since configs live in the database and could later be user- or LLM-submitted.

**Error handling:** each executor throws a typed `ApiError` (or `VendorError`, `ValidationError`) on failure. The engine catches at the step level: if `onError: "CONTINUE"`, log and proceed; if `"FAIL"` (default), abort the workflow and let the centralized Express error-handling middleware translate it into a standardized HTTP error response.

---

## Step 7 — End-to-end execution flow (verify-pan example)

1. `POST /api/verify-pan` hits the dynamic catch-all route.
2. `requestId` middleware stamps a UUID; auth middleware validates JWT/API key.
3. `WorkflowController.handle()` — thin: pulls `req.body`, calls `workflowService.execute(endpoint, method, req)`.
4. `WorkflowService` uses `WorkflowRepository` to fetch the matching, active `WorkflowConfig` from MongoDB by `endpoint + method + version`.
5. `WorkflowService` runs the request through `RequestValidator` against `config.validation`. Fails fast with `400` on violation.
6. `WorkflowService` builds an initial `ExecutionContext` and hands it + `config.steps` to `WorkflowEngine.run()`.
7. Engine iterates steps in order:
   - `callVendorA` (`API_CALL`) → `ApiCallExecutor` maps the request via `Transformer`, calls `VendorA` through `HttpClient` (with retry policy), maps the vendor response back into `context.steps.callVendorA`.
   - `callVendorB` (`CONDITION`) → evaluates `steps.callVendorA.isValid`; if true, recursively runs its nested `fetchGst` step the same way.
   - `mergeResults` (`MERGE`) → combines named step outputs into one object.
8. Engine returns the final `context` to `WorkflowService`.
9. `WorkflowService` resolves `config.response` templates against the final context to build the standardized response body, and asynchronously persists an `ExecutionLog` document via `ExecutionLogRepository` (request ID, workflow ID, per-step status/timing, overall status).
10. `WorkflowController` sends the standardized JSON response to the client.
11. If any step threw, the centralized error middleware catches it, logs the failure (still attaching requestId), and returns a standardized error envelope with the correct HTTP status.

**Standardized response envelope** (both success and error paths use the same shape):
```json
{
  "success": true,
  "requestId": "a1b2c3",
  "data": { "...": "resolved response template" },
  "error": null
}
```
