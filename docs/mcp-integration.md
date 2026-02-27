---
id: mcp-integration
title: MCP Integration Guide
sidebar_position: 3
---

This guide walks through integrating Paynexus as a **Model Context Protocol (MCP)** server in an AI IDE such as Claude Code. The goal is to let agents safely create checkout sessions and run compliance scans without leaving the IDE.

## Conceptual model

From the IDE’s perspective:

- Paynexus is an MCP server exposing tools.
- The IDE (and agent) calls those tools with JSON arguments.
- The MCP server translates tool calls into HTTP requests against the Paynexus API.
- Responses include rich, structured data: URLs, IDs, risk scores, explanations.

Available tools (minimal hackathon surface):

- `createCheckoutSession`
- `complianceScan`
- `createApiKey` (optional)

---

## 1. MCP server configuration

For a Claude Code–style IDE, you typically configure MCP servers via a JSON or YAML file.

Example `mcp_servers.json`:

```json
{
  "paynexus": {
    "command": "node",
    "args": ["./mcp/paynexus-server.js"],
    "env": {
      "PAYNEXUS_API_BASE_URL": "https://api.sandbox.paynexus.dev",
      "PAYNEXUS_MERCHANT_TOKEN": "pnx_test_merchant_123",
      "PAYNEXUS_RISK_API_KEY": "pnx_test_risk_abc"
    }
  }
}
```

The IDE launches `paynexus-server.js`, which implements the MCP protocol and tool definitions.

---

## 2. Defining Paynexus tools (Node.js)

Your MCP server exposes Paynexus tools using the MCP SDK.

Example `createCheckoutSession` tool:

```ts
// mcp/tools/createCheckoutSession.ts
import { z } from "zod";
import { defineTool } from "@modelcontextprotocol/sdk";
import { paynexusClient } from "../client";

export const createCheckoutSession = defineTool({
  name: "createCheckoutSession",
  description:
    "Create a Paynexus checkout session with MoR coverage and risk evaluation.",
  schema: z.object({
    amount: z.number().int().positive(),
    currency: z.string().length(3),
    lineItems: z
      .array(
        z.object({
          sku: z.string(),
          name: z.string(),
          quantity: z.number().int().positive()
        })
      )
      .min(1),
    metadata: z.record(z.any()).optional()
  }),
  async run(args, ctx) {
    const response = await paynexusClient.post("/v1/checkout/sessions", {
      amount: args.amount,
      currency: args.currency.toUpperCase(),
      line_items: args.lineItems,
      metadata: {
        ...args.metadata,
        mcp_client_id: ctx.clientId ?? "unknown"
      }
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(response.data, null, 2)
        }
      ]
    };
  }
});
```

The `paynexusClient` is a thin HTTP client that signs requests with your merchant token.

---

## 3. Calling tools from the agent

The IDE orchestrates tool calls, but it’s important to understand the payloads.

Example tool call from an AI agent (conceptual):

```json
{
  "tool": "createCheckoutSession",
  "arguments": {
    "amount": 4999,
    "currency": "usd",
    "lineItems": [
      {
        "sku": "ai-credits-100k",
        "name": "100k AI tokens",
        "quantity": 1
      }
    ],
    "metadata": {
      "experiment": "onboarding-v2",
      "origin": "claude-code"
    }
  }
}
```

Expected Paynexus response (shortened):

```json
{
  "id": "sess_01HPCJ2QTBZ3CQG2P3QFQ1X2B6",
  "status": "PENDING_RISK",
  "amount": 4999,
  "currency": "USD",
  "checkout_url": "https://checkout.sandbox.paynexus.dev/s/sess_01HPCJ2Q...",
  "risk": {
    "score": 0.17,
    "label": "low",
    "explanation": "New merchant with low aggregate exposure; first-time buyer with clean device graph."
  }
}
```

The agent can then:

- Post the `checkout_url` to the user.
- Log `risk` to the project README or ops log.
- Use the `id` to query status later.

---

## 4. Compliance scan as a standalone tool

Not every action needs to create a session. The agent might want to **preflight**:

```ts
// mcp/tools/complianceScan.ts
import { z } from "zod";
import { defineTool } from "@modelcontextprotocol/sdk";
import { paynexusClient } from "../client";

export const complianceScan = defineTool({
  name: "complianceScan",
  description:
    "Run a compliance risk scan using the Paynexus GNN-based engine.",
  schema: z.object({
    merchantId: z.string(),
    buyerId: z.string(),
    amount: z.number().int().positive(),
    currency: z.string().length(3),
    country: z.string().length(2),
    ipAddress: z.string().optional()
  }),
  async run(args) {
    const response = await paynexusClient.post("/v1/compliance/scan", {
      merchant_id: args.merchantId,
      buyer_id: args.buyerId,
      amount: args.amount,
      currency: args.currency.toUpperCase(),
      country: args.country.toUpperCase(),
      ip_address: args.ipAddress
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(response.data, null, 2)
        }
      ]
    };
  }
});
```

This tool can be used early in an agent’s reasoning chain to decide whether to even propose a checkout.

---

## 5. Example workflow in an AI IDE

A typical flow in Claude Code:

1. User: “Create a paid tier for this project at $29/month and give me a payment link.”
2. Agent:
   - Designs the tier (code, env vars, docs).
   - Calls `complianceScan` with buyer and merchant context.
   - If acceptable, calls `createCheckoutSession`.
3. Agent returns a structured answer:

```json
{
  "plan": "Introduce Pro tier at $29/month billed monthly.",
  "checkoutSessionId": "sess_01HPCJ2QTBZ3CQG2P3QFQ1X2B6",
  "checkoutUrl": "https://checkout.sandbox.paynexus.dev/s/sess_01HPCJ2Q...",
  "risk": {
    "score": 0.12,
    "label": "low"
  }
}
```

From the user’s standpoint, monetization just appears as part of the agent’s normal development loop.

---

## 6. Security considerations

- The MCP server should be deployed close to the Paynexus API (same VPC/region if possible).
- Merchant tokens and risk API keys are environment variables, never embedded in prompts.
- Per-tool rate limits and timeouts can be enforced at the MCP layer to prevent runaway agent behavior.
- The risk engine is authoritative: checkout sessions are never marked `APPROVED` until a risk response is recorded.

