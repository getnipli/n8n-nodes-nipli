# n8n-nodes-nipli

An [n8n](https://n8n.io) community node for [Nipli](https://nipli.pl/en/api): Polish company data from public registers. Look up companies in the National Court Register (KRS), pull financial statements, boards and shareholders, beneficial owners, registry events, EU-funded projects and public tenders, and use them in your workflows.

## Installation

In n8n: **Settings → Community Nodes → Install**, then enter `n8n-nodes-nipli`.

See the [n8n community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/) for self-hosted setups.

## Credentials

Create an API key at [nipli.pl/app/api](https://nipli.pl/app/api). The first key comes with a free trial: 100 requests within 30 days, no card required. In n8n add a **Nipli API** credential and paste the key. Testing the credential runs a search with no match, which is free.

## Operations

| Resource | Operations |
|---|---|
| Company | Search (name, NIP, KRS, REGON), Get profile, Get by NIP (invoice data), Get financials, Get website data, Get e-mails, Get phones, Get beneficial owners, Get people, Get events, Find by filters (industry, region, revenue, profit and more) |
| Person | Search, Get (all companies and roles), Get relations |
| Event | Search registry events across KRS (board, capital and address changes, registrations, restructurings, arrears) |
| Grant | Search EU-funded projects |
| Tender | Search public procurement notices (BZP) |

**Find by filters** returns a free estimate (number of matches and cost) unless you turn on **Fetch Data**.

The node can also be used as a tool by the n8n AI Agent.

## Pricing

Usage is billed in Nipli tokens (1 token = 0.01 PLN), only for data actually returned. An empty result costs nothing. Every list operation has a **Limit** field that caps the cost. Rates: [nipli.pl/en/api](https://nipli.pl/en/api).

## Coverage

About 1.2 million KRS entities and about 4.6 million financial statements. Sole proprietorships (CEIDG) are not available. PESEL numbers and dates of birth are never returned.

## Resources

- [API documentation](https://nipli.pl/en/api)
- [OpenAPI specification](https://api.nipli.pl/api/docs-json)
- [Nipli MCP server for AI assistants](https://github.com/getnipli/nipli-mcp)

## License

[MIT](LICENSE)
