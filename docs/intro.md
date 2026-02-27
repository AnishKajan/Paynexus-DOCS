---
id: intro
title: Autonomous MoR for AI-native products
slug: /
sidebar_position: 1
---

Paynexus is an AI-native, compliance-first payment infrastructure and Merchant of Record (MoR) platform designed for autonomous agents, not just human operators.

## The problem: AI builds faster than it can monetize

LLM agents can:

- Ship full-stack prototypes in hours.
- Orchestrate infra, data, and product logic.
- Iterate on pricing and packaging continuously.

But actually **charging money** for those capabilities is still stuck in the human loop:

- **Manual payment ops**: Incorporating Stripe/Adyen, tax logic, FX, refunds, chargebacks.
- **Fragmented compliance**: KYC, KYB, AML, sanctions screening, risk models, policy engines.
- **Regulatory surface area**: VAT, GST, PSD2, SCA, PCI-DSS, country-specific obligations.
- **Slow Merchant of Record onboarding**: Weeks of underwriting and manual checks.

This creates an impedance mismatch: AI can spin up value in minutes, but payments and compliance still assume a human-led integration cycle.

## The Paynexus thesis

Paynexus treats **getting paid compliantly as a machine-native primitive**.

We expose a **Model Context Protocol (MCP)** server that allows agents to:

- **Create checkout sessions** dynamically (per user, per agent, per experiment).
- **Issue and revoke API keys** without human intervention.
- **Run compliance + risk scans** via an IBM watsonx Graph Neural Network (GraphSAGE) model.
- **Operate under Paynexus as Merchant of Record**, outsourcing tax, FX, and chargeback handling.

All of this is accessible via tools that AI coding environments (Claude Code, Cursor, etc.) can call directly.

In other words: **agents write the product _and_ wire up monetization / MoR in a single context window.**

## Product pillars

- **AI-native interface**: Every primitive is a tool that an agent can call (`createCheckoutSession`, `createApiKey`, `complianceScan`, etc.).
- **Compliance-first by construction**: Every payment flow is passed through a GNN-based risk engine backed by IBM watsonx.
- **MoR abstraction**: Paynexus acts as Merchant of Record, so you focus on product logic, not tax tables.
- **Composable architecture**:
  - Frontend: Next.js, matching your existing Vercel landing page.
  - Payment engine: Rust (Axum) for deterministic, low-latency payment orchestration.
  - Auth + data: Supabase for auth, row-level security, and metadata.
  - MCP server: Node.js/TypeScript bridge between LLM tools and the payment core.

## What an agent can do in a single session

From an AI IDE, an autonomous agent can:

1. Generate a pricing experiment.
2. Call `createCheckoutSession` to spin up a payment link.
3. Run `complianceScan` on buyer + transaction context.
4. Persist operational events via Supabase.
5. Surface a link or embedded checkout UI to the human user.

Example interaction from the agent’s perspective:

```json
{
  "tool": "createCheckoutSession",
  "arguments": {
    "amount": 1999,
    "currency": "USD",
    "lineItems": [
      {
        "sku": "ai-agent-seat",
        "name": "AI Agent Seat",
        "quantity": 1
      }
    ],
    "metadata": {
      "experiment_id": "exp_2025_10_pricing_v3",
      "buyer_segment": "startup",
      "origin": "claude-code"
    }
  }
}
```

The agent receives a deeply-instrumented response: checkout URL, session id, risk scores, and MoR-validated status.

## Where to go next

- **Architecture overview**: Understand how Next.js, Rust/Axum, Supabase, and the MCP server fit together in `architecture.md`.
- **MCP integration**: Wire Paynexus tools into Claude Code or other MCP-aware IDEs in `mcp-integration.md`.
- **GNN compliance engine**: Explore the mocked IBM watsonx GraphSAGE risk pipeline in `gnn-compliance.md`.
