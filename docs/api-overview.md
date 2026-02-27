---
id: api-overview
title: API Overview
slug: /api/overview
sidebar_position: 10
---

This page is a concise overview of the Paynexus HTTP API surface that backs the MCP tools.

- `POST /v1/checkout/sessions` — create a checkout session under Paynexus as Merchant of Record.
- `POST /v1/compliance/scan` — run a standalone GNN-backed compliance scan.
- `GET /v1/checkout/sessions/{id}` — fetch a session and its risk decision.

The API is JSON-only and designed to be **agent-friendly**: stable schemas, explicit status fields, and structured risk responses that line up with the examples in the rest of this documentation.

