---
id: gnn-compliance
title: GNN Compliance & Risk Engine
sidebar_position: 4
---

Paynexus uses a **Graph Neural Network (GNN)**-based risk engine, conceptually backed by IBM watsonx GraphSAGE, to evaluate every payment flow. This page documents the mocked integration and the JSON schema used in responses.

> In the hackathon implementation, the underlying model is mocked, but the API surface and output schema are designed to be drop-in compatible with a real watsonx deployment.

---

## Risk model intuition

Traditional rules engines struggle with:

- Entity linkages (merchant → buyer → device → IP → card).
- Temporal behavior.
- Cross-merchant and cross-vertical patterns.

GraphSAGE operates on a graph where:

- Nodes represent merchants, buyers, payment instruments, IPs, devices, geos, etc.
- Edges represent interactions: “used card X at merchant Y”, “logged in from IP Z”.

The model produces:

- A scalar risk score in \[0, 1\].
- A categorical risk label (`low`, `medium`, `high`, `blocked`).
- A structured explanation that Paynexus surfaces directly to agents and dashboards.

---

## Risk scan request schema

The Rust engine calls the risk service with a normalized payload.

```json
{
  "merchant": {
    "id": "mrc_01HPAQ1E0M4C3T8A0C2D1ZK3R7",
    "country": "US",
    "mcc": "5734",
    "age_days": 42
  },
  "buyer": {
    "id": "usr_01HPASF7EQ9B3C7Z9T1C7VR8J4",
    "country": "DE",
    "account_age_days": 5
  },
  "transaction": {
    "amount": 1999,
    "currency": "USD",
    "type": "checkout_session",
    "ip_address": "203.0.113.10",
    "device_fingerprint": "dev_fpr_7b5c2dfe3",
    "created_at": "2025-10-24T12:34:56Z"
  },
  "graph_context": {
    "prior_chargebacks": 0,
    "shared_devices_with_high_risk_buyers": 0,
    "shared_cards_with_high_risk_buyers": 0,
    "velocity_last_24h": 3
  }
}
```

This payload is serialized by the Rust engine and sent to the mocked watsonx endpoint.

---

## Risk scan response schema

The risk service returns a stable JSON contract.

```json
{
  "risk": {
    "score": 0.23,
    "label": "low",
    "model_version": "graphsage-pxn-sandbox-2025-10-01",
    "explanation": {
      "primary_factors": [
        "Merchant age is moderate with no historical chargebacks.",
        "Buyer is new but has low velocity and no shared devices with high-risk accounts."
      ],
      "graph_signals": {
        "device_degree": 1,
        "ip_degree": 4,
        "high_risk_neighbor_ratio": 0.0
      },
      "feature_importance": {
        "merchant_age_days": 0.32,
        "buyer_account_age_days": 0.21,
        "velocity_last_24h": 0.18,
        "prior_chargebacks": 0.14
      }
    }
  },
  "decision": {
    "action": "allow",
    "reason": "Score below low-risk threshold and no adverse graph neighbors.",
    "thresholds": {
      "allow_max": 0.4,
      "review_min": 0.4,
      "block_min": 0.8
    }
  }
}
```

The payment engine stores this blob alongside the checkout session and propagates summarized fields (`score`, `label`, `action`) to the session record.

---

## Rust integration (mocked watsonx client)

The Rust side treats the risk engine as an HTTP client.

```rust
// crates/payment-engine/src/risk/mod.rs
use serde::{Deserialize, Serialize};

#[derive(Serialize)]
pub struct RiskRequest {
    // Fields elided for brevity; mirrors JSON above
}

#[derive(Deserialize, Debug, Clone)]
pub struct RiskResponse {
    pub risk: RiskBlock,
    pub decision: DecisionBlock,
}

#[derive(Deserialize, Debug, Clone)]
pub struct RiskBlock {
    pub score: f32,
    pub label: String,
    pub model_version: String,
    pub explanation: serde_json::Value,
}

#[derive(Deserialize, Debug, Clone)]
pub struct DecisionBlock {
    pub action: String,
    pub reason: String,
}

pub async fn evaluate_session(
    client: &reqwest::Client,
    request: &RiskRequest,
) -> RiskResponse {
    // In production this would call IBM watsonx; for hackathons we mock.
    let res = client
        .post("https://sandbox.paynexus.dev/risk/graphsage/score")
        .json(request)
        .send()
        .await
        .expect("risk request failed");

    res.json::<RiskResponse>()
        .await
        .expect("invalid risk response")
}
```

The calling code binds `RiskResponse` to the checkout session domain model.

---

## Surfacing risk back to agents

The MCP tools expose the risk block in responses so that agents can reason about it.

Example API response from `POST /v1/checkout/sessions`:

```json
{
  "id": "sess_01HPCJ2QTBZ3CQG2P3QFQ1X2B6",
  "status": "PENDING_RISK",
  "amount": 1999,
  "currency": "USD",
  "checkout_url": "https://checkout.sandbox.paynexus.dev/s/sess_01HPCJ2Q...",
  "risk": {
    "score": 0.23,
    "label": "low",
    "model_version": "graphsage-pxn-sandbox-2025-10-01",
    "decision": {
      "action": "allow",
      "reason": "Score below low-risk threshold and no adverse graph neighbors."
    }
  }
}
```

Agents can:

- Abort a flow if `action` is `block`.
- Escalate to a human if `action` is `review`.
- Proceed and show a payment link if `action` is `allow`.

---

## Example Node.js consumer

For direct backend integration (for example, if you bypass MCP and call the risk API yourself):

```ts
// apps/backend/src/risk/paynexusRiskClient.ts
import axios from "axios";

export async function runComplianceScan(payload: unknown) {
  const res = await axios.post(
    "https://api.sandbox.paynexus.dev/v1/compliance/scan",
    payload,
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYNEXUS_RISK_API_KEY}`,
        "Content-Type": "application/json"
      },
      timeout: 5000
    }
  );

  const { risk, decision } = res.data;

  if (decision.action === "block") {
    throw new Error(
      `Blocked by Paynexus risk engine: ${decision.reason} (score=${risk.score})`
    );
  }

  return { risk, decision };
}
```

This mirrors exactly what the MCP tools do under the hood but may be used by non-agent microservices.

---

## Summary

- The GNN risk engine is modeled as an external service returning a stable JSON contract.
- The hackathon build mocks the IBM watsonx GraphSAGE call, but all wiring (types, endpoints, thresholds) is production-shaped.
- Both human engineers and AI agents get the same structured signal, so they can reason coherently about risk, compliance, and MoR decisions.

