---
id: architecture
title: Architecture Overview
sidebar_position: 2
---

This page describes the reference architecture for Paynexus as used in the hackathon implementation. It is intentionally opinionated and optimized for **AI-agent control** and **compliance-first payments**.

## High-level components

- **Next.js frontend** (Vercel)
- **Rust/Axum payment engine**
- **Supabase** (Auth + Postgres)
- **Node.js MCP server** (Model Context Protocol tools for agents)
- **Mocked IBM watsonx GraphSAGE** risk scoring (GNN)

---

## Frontend: Next.js (docs + landing)

The public-facing surface area is a Next.js application deployed on Vercel:

- Marketing: cinematic landing page explaining Paynexus and MoR concepts.
- Docs: the Docusaurus instance in this repo mirrors the look and feel.
- Developer console (optional): minimal UI for inspecting sessions and risk decisions.

A simplified route that surfaces checkout sessions might look like:

```ts
// apps/web/app/(dashboard)/sessions/page.tsx
import { cookies } from "next/headers";

async function fetchSessions() {
  const res = await fetch(process.env.PAYNEXUS_API_URL + "/sessions", {
    headers: {
      Authorization: `Bearer ${cookies().get("pnx_token")?.value ?? ""}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch sessions");
  }

  return res.json();
}

export default async function SessionsPage() {
  const sessions = await fetchSessions();

  return (
    <main className="max-w-5xl mx-auto py-12 text-slate-100">
      <h1 className="text-2xl font-semibold mb-6">Checkout Sessions</h1>
      <pre className="bg-black/60 border border-purple-700/60 rounded-xl p-4 text-xs overflow-x-auto">
        {JSON.stringify(sessions, null, 2)}
      </pre>
    </main>
  );
}
```

---

## Backend payment engine: Rust + Axum

The core payment orchestration engine is implemented in Rust using **Axum**:

- Deterministic, low-latency handlers for all payment primitives.
- Explicit state machines for session lifecycle: `CREATED → PENDING_RISK → APPROVED → CAPTURED / REJECTED`.
- Strong typing for amounts, currencies, and risk outputs.

Example `create_checkout_session` handler:

```rust
// crates/payment-engine/src/http/create_checkout_session.rs
use axum::{Json, extract::State};
use serde::{Deserialize, Serialize};
use crate::{
    state::AppState,
    risk,
    models::{CheckoutSession, Money},
};

#[derive(Deserialize)]
pub struct CreateCheckoutSessionRequest {
    amount: i64,
    currency: String,
    line_items: Vec<LineItem>,
    metadata: Option<serde_json::Value>,
}

#[derive(Deserialize, Serialize, Clone)]
pub struct LineItem {
    sku: String,
    name: String,
    quantity: i32,
}

#[derive(Serialize)]
pub struct CreateCheckoutSessionResponse {
    session: CheckoutSession,
}

pub async fn handler(
    State(state): State<AppState>,
    Json(body): Json<CreateCheckoutSessionRequest>,
) -> Json<CreateCheckoutSessionResponse> {
    let money = Money::new(body.amount, body.currency.parse().unwrap());
    let draft = CheckoutSession::new(money, body.line_items, body.metadata);

    // Call GNN risk scoring (mocked IBM watsonx GraphSAGE)
    let risk_score = risk::evaluate_session(&state.risk_client, &draft).await;

    let session = state
        .repo
        .insert_session_with_risk(draft, risk_score)
        .await
        .expect("failed to insert session");

    Json(CreateCheckoutSessionResponse { session })
}
```

The engine exposes a stable HTTP/JSON surface that the MCP server can call.

---

## Auth + data: Supabase

Paynexus uses **Supabase** for:

- Auth (email, OAuth, and service tokens).
- Multi-tenant isolation via Postgres row-level security.
- Event and risk logs.

A simplified DDL sketch:

```sql
create table merchants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id),
  amount bigint not null,
  currency text not null,
  status text not null,
  risk_score numeric(5, 2),
  risk_label text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

alter table checkout_sessions enable row level security;

create policy "merchant_can_see_own_sessions"
  on checkout_sessions
  for select
  using (auth.uid() = merchant_id);
```

Supabase keys are **never** exposed directly to the agent. The MCP server is the boundary.

---

## Model Context Protocol (MCP) server: Node.js/TypeScript

The MCP server exposes Paynexus as a **toolbox for agents**:

- `createCheckoutSession` → calls Rust engine HTTP API.
- `createApiKey` → provisions scoped API keys in Supabase and Rust.
- `complianceScan` → calls GNN risk engine, surfaces an explanation.

Example tool implementation (simplified):

```ts
// mcp/tools/createCheckoutSession.ts
import { z } from "zod";
import { defineTool } from "@modelcontextprotocol/sdk";
import { pnxClient } from "../client";

export const createCheckoutSession = defineTool({
  name: "createCheckoutSession",
  description: "Create a Paynexus checkout session as Merchant of Record.",
  schema: z.object({
    amount: z.number().int().positive(),
    currency: z.string().length(3),
    lineItems: z
      .array(
        z.object({
          sku: z.string(),
          name: z.string(),
          quantity: z.number().int().positive(),
        })
      )
      .min(1),
    metadata: z.record(z.any()).optional(),
  }),
  async run(args, ctx) {
    const res = await pnxClient.post("/v1/checkout/sessions", args, {
      headers: {
        "X-Agent-Id": ctx.clientId ?? "unknown",
      },
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(res.data, null, 2),
        },
      ],
    };
  },
});
```

---

## Mocked IBM watsonx GraphSAGE risk engine

The risk engine is conceptually:

1. Ingests entity graph: merchant, buyer, payment instrument, geo, device, IP.
2. Embeds nodes with GraphSAGE.
3. Produces a risk score and label, plus structured reasoning.

The hackathon implementation mocks this with a deterministic function, but keeps the **JSON schema** and call pattern identical to a real watsonx deployment. Details are covered in `gnn-compliance.md`.

