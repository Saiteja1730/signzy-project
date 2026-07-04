# Low-Code API Orchestration Platform

<div align="center">
  <h3>A configuration-driven backend for defining client-facing APIs without writing business logic code.</h3>
</div>

---

## 1. Project Overview

The **Low-Code API Orchestration Platform** is designed to eliminate the need for writing repetitive backend code when integrating with third-party vendors. The objective is simple: **Define APIs as JSON configuration documents, not as code.**

By relying on a completely **configuration-driven architecture**, developers (and non-developers) can design complex API orchestration pipelines—involving validation, mapping, conditional branching, retries, and data aggregation—simply by pushing a JSON document to the database.

The generic workflow engine dynamically reads this configuration at runtime and executes it step-by-step. Furthermore, the platform comes with a powerful **AI Workflow Generator** that allows users to describe their API needs in natural language, which the AI translates into a fully functional, ready-to-execute workflow configuration.

---

## 2. Features

- **Dynamic Workflow Creation**: Build and deploy new endpoints instantly via JSON without restarting the server.
- **Generic Workflow Engine**: A robust, agnostic engine that executes step chains (API calls, merges, conditions) blindly based on config.
- **Request Validation**: Schema-based JSON validation built directly into the workflow config.
- **Request & Response Mapping**: A powerful templating system (`{{request.body.field}}`) to map payloads seamlessly.
- **Conditional Execution**: Safe, AST-parsed expression evaluation for branching logic (e.g., `if success == true then...`).
- **Retry Policy**: Configurable exponential backoff and retries for flaky vendor API calls.
- **Logging & Execution Timeline**: Persistent, step-by-step execution traces available for visual debugging.
- **AI Workflow Generator**: Convert natural language descriptions into valid JSON configurations.
- **AI Workflow Suggestions**: Automatically suggest improvements (retries, parallelization) for your workflows.
- **AI Workflow Explanation**: Translate complex JSON workflows into plain English.
- **AI Test Case Generation**: Automatically generate positive and negative JSON test payloads.
- **Swagger Documentation**: Beautiful, auto-generated OpenAPI documentation.
- **Docker Ready**: Fully containerized environment for zero-friction setup.
- **JWT / API Key Authentication**: Secure admin and client boundaries.

---

## 3. Architecture Diagram

```mermaid
graph TD
    Client["Client / Frontend"] -->|REST API Request| ExpressApp["Express Router (Catch-all)"]
    
    subgraph Platform 
        ExpressApp -->|Resolves Endpoint| Controller["WorkflowController"]
        Controller -->|Lookup| DB[("MongoDB (WorkflowConfig)")]
        Controller -->|Executes Config| Engine["WorkflowEngine"]
        
        subgraph Engine Core
            Engine --> Context["ExecutionContext"]
            Engine --> Factory["StepExecutorFactory"]
            Factory -->|Strategy Pattern| Executors["Executors (API, Transform, Condition, etc.)"]
        end
        
        Executors -->|Parse Context| Transformer["TemplateTransformer"]
    end
    
    Executors -->|Outbound HTTPS| Vendors["Third-Party Vendors (OCR, Fraud, etc.)"]
    Executors -->|Log Execution| Logger[("MongoDB (ExecutionLog)")]
```

---

## 4. Installation Guide

### Prerequisites
- Node.js (v18+)
- MongoDB (or use the provided Atlas cluster connection)
- Docker (optional)

### Setup Steps
1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/low-code-orchestrator.git
   cd low-code-orchestrator
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Rename `.env.example` to `.env` and fill in the details. 
   *(Note for reviewers: The default `.env` is already configured with an active MongoDB Atlas cluster and API keys).*
   ```env
   MONGO_URI=mongodb+srv://...
   API_KEYS=demo-api-key-123
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=admin123
   ```

4. **Seed the Database** (Populate mock vendors and workflows)
   ```bash
   npm run seed
   ```

5. **Start the Mock Vendor Server** (in a separate terminal)
   ```bash
   node src/mock-vendors/mockVendorServer.js
   ```

6. **Start the Platform**
   ```bash
   npm run dev
   ```

**Quick Links:**
- **Admin Dashboard**: `http://localhost:3000/`
- **Swagger Docs**: `http://localhost:3000/api-docs`

---

## 5. Demo Flow

The true power of this platform is the seamless transition from natural language to executed API.

```
[ Natural Language Prompt ]
          ↓
[ AI Workflow Generator ]
          ↓
[ Generate Workflow JSON ]
          ↓
[ Save Workflow (MongoDB) ]
          ↓
[ Client Calls New API Endpoint ]
          ↓
[ Workflow Engine Executes Config ]
          ↓
[ Step Executors Fire ]
          ↓
[ Vendor APIs Invoked ]
          ↓
[ Standardized JSON Response Returned ]
```

---

## 6. Configuration Driven Example

Creating a brand new API requires **zero backend code changes**. You simply push a JSON configuration.

### Example Configuration:
```json
{
  "name": "basic-pan-verification",
  "endpoint": "/verify-pan",
  "method": "POST",
  "validation": {
    "pan": { "type": "string", "required": true }
  },
  "steps": [
    {
      "name": "callOcr",
      "type": "API_CALL",
      "vendor": "OcrVendor",
      "path": "/pan/verify",
      "method": "POST",
      "requestMapping": { "pan_number": "{{request.body.pan}}" },
      "responseMapping": { "isValid": "{{response.body.status}}" }
    }
  ],
  "response": { "success": "{{steps.callOcr.isValid}}" }
}
```
If you `POST` this JSON to `/admin/workflows`, a brand new functional API instantly goes live at `POST /verify-pan`.

---

## 7. API Documentation

Interactive API documentation is provided via Swagger. 
You can view, authenticate, and test all Admin CRUD operations by navigating to:
**[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**

*(Login with `admin` / `admin123` to generate a Bearer token).*

---

## 8. Example Test Cases

### SUCCESS SCENARIOS

**✔ Valid PAN**
- **API**: `POST /verify-pan`
- **Request**: `{"pan": "ABCDE1234F", "name": "Demo"}`
- **Response**: `{"success": true, "data": {"panValid": true}}`
- **Status**: `200 OK`

**✔ Valid Document Upload**
- **API**: `POST /verify-document`
- **Request**: `{"documentBase64": "valid_base64_string", "selfieBase64": "..."}`
- **Response**: `{"success": true, "data": {"fraudScore": 0.12, "faceMatchScore": 0.94}}`
- **Status**: `200 OK`

### FAILURE SCENARIOS

**✖ Invalid PAN format**
- **API**: `POST /verify-pan`
- **Request**: `{"pan": "12345"}`
- **Response**: `{"success": false, "error": {"code": "VALIDATION_ERROR", "message": "Field 'pan' does not match pattern"}}`
- **Status**: `400 Bad Request`

**✖ Unsupported Document (Meme/Random Image)**
- **API**: `POST /verify-document`
- **Request**: `{"documentBase64": "hash_resulting_in_meme"}`
- **Response**: `{"success": false, "error": {"code": "INVALID_DOCUMENT", "message": "Uploaded file appears to be a meme."}}`
- **Status**: `200 OK` (Logical failure returned safely by mock vendor)

**✖ Invalid API Key**
- **API**: `POST /verify-pan`
- **Header**: `x-api-key: wrong_key`
- **Response**: `{"success": false, "error": "Invalid API key"}`
- **Status**: `401 Unauthorized`

---

## 9. Screenshots

*(Replace placeholders with actual project screenshots)*

- **Home Page / Dashboard**: `[screenshot-dashboard.png]`
- **AI Workflow Generator**: `[screenshot-ai-generator.png]`
- **Generated Workflow JSON**: `[screenshot-json.png]`
- **Active Workflows**: `[screenshot-active-workflows.png]`
- **Execution Timeline**: `[screenshot-timeline.png]`
- **Swagger Documentation**: `[screenshot-swagger.png]`

---

## 10. Configuration Change Demonstration

**Goal:** Create a "Bank Verification" API without writing code.

**Old Workflow Environment:**
You have `/verify-pan` and `/aadhaar-kyc`. You need to add Bank Account verification.

**New Workflow JSON:**
```json
{
  "name": "bank-verification",
  "endpoint": "/verify-bank",
  "method": "POST",
  "validation": {
    "accountNumber": { "type": "string", "required": true },
    "ifsc": { "type": "string", "required": true }
  },
  "steps": [
    {
      "name": "checkBank",
      "type": "API_CALL",
      "vendor": "BankVendor",
      "path": "/account/lookup",
      "method": "POST",
      "requestMapping": { "acc": "{{request.body.accountNumber}}" },
      "responseMapping": { "status": "{{response.body.status}}" }
    }
  ],
  "response": { "verified": "{{steps.checkBank.status}}" }
}
```

**Result:**
You save the workflow. Instantly, `POST /verify-bank` is available and fully functional. 
**No backend code changes are required.** The Express router catches the endpoint, queries MongoDB, and runs the generic engine.

---

## 11. Logical Pipeline Execution (Per Assignment Requirements)

To fulfill the specific assignment requirements, the engine explicitly processes every API configuration as a sequential logical pipeline.

### Generic Pipeline Model
```
Client Request
        │
        ▼
Request Validation (Schema)
        │
        ▼
Field Mapping (Template resolution)
        │
        ▼
Vendor API 1
        │
        ▼
Condition Evaluation (Safe AST parser)
        │
   ┌────┴─────┐
   │          │
Success     Failure
   │          │
   ▼          ▼
Vendor API2  Return Error
   │
   ▼
Response Transformation
   │
   ▼
Merge Response (if required)
   │
   ▼
Standardized Response
   │
   ▼
Execution Logs
```

### Sample Workflow 1: Verify PAN
```
Client
↓
Verify PAN
↓
Vendor A
↓
Transform
↓
Return
```

### Sample Workflow 2: Validate Aadhaar
```
Client
↓
Validate Aadhaar
↓
Vendor A
↓
Condition
↓
Vendor B
↓
Merge
↓
Return
```

### Sample Workflow 3: Verify Document (OCR + Fraud)
```
Client
↓
Upload Document
↓
OCR
↓
Fraud Detection
↓
Face Match
↓
Aggregate
↓
Return
```

---

## 12. AI Features

The platform is supercharged with Generative AI capabilities to aid API configuration:

1. **`POST /admin/workflows/generate`**
   - **Request**: `{"prompt": "Create an API that validates a PAN."}`
   - **Response**: Fully formed, valid JSON Workflow Config ready for deployment.

2. **`POST /admin/workflows/suggestions`**
   - **Request**: A raw WorkflowConfig JSON.
   - **Response**: Plain text suggestions (e.g., *"Add a RetryPolicy to your OCR step to handle timeouts."*)

3. **`POST /admin/workflows/explain`**
   - **Request**: A raw WorkflowConfig JSON.
   - **Response**: A plain English, non-technical explanation of the API's execution steps.

4. **`POST /admin/workflows/generate-tests`**
   - **Request**: A raw WorkflowConfig JSON.
   - **Response**: A JSON array of positive and negative mock request payloads.

---

## 12. Folder Structure

```
src/
  ├── config/          # Environment variables and DB connection logic
  ├── controllers/     # Thin adapters wrapping business services
  ├── engine/          # CORE: WorkflowEngine & ExecutionContext (The brain)
  ├── executors/       # Pluggable Strategy implementations (API_CALL, TRANSFORM, etc.)
  ├── middlewares/     # Auth, rate limiting, and generic error handling
  ├── mock-vendors/    # Standalone mock server for realistic third-party testing
  ├── models/          # Mongoose ODM Schemas
  ├── repositories/    # Database abstraction layer
  ├── routes/          # Express route definitions
  ├── services/        # Business logic and AI integrations
  ├── transformers/    # The {{template}} resolution engine
  └── validators/      # JSON Schema payload validators
```

---

## 13. Future Improvements

To take this platform to enterprise production scale, the following improvements are suggested:
- **Real OCR & Face Match**: Swap the mock vendors for live AWS Rekognition or Google Vision AI endpoints.
- **Redis Cache**: Implement Redis to cache frequently accessed `WorkflowConfig` documents to reduce MongoDB latency.
- **Kubernetes (K8s)**: Deploy using K8s for auto-scaling under heavy traffic.
- **Event Streaming**: Emit execution logs to Apache Kafka for asynchronous processing instead of saving directly to MongoDB.
- **Multi-Tenant Support**: Add `tenantId` boundaries for SaaS distribution.

---

## 14. Submission Checklist

- [x] Create a completely Configuration-Driven Architecture
- [x] Support `API_CALL`, `CONDITION`, `TRANSFORM`, `MERGE` step types
- [x] Handle deep JSON request/response mapping (`{{...}}`)
- [x] Implement robust Retry Policies and Error Handling
- [x] Build an Execution Timeline and Logging mechanism
- [x] Provide complete Swagger API Documentation
- [x] Ensure No Hardcoded Workflow Logic in the backend code
- [x] Implement AI Workflow Generation
- [x] Support Image Uploads (via Base64) natively in the flow
- [x] Deliver a polished, responsive Frontend Dashboard
- [x] Containerized via Docker / Docker Compose
