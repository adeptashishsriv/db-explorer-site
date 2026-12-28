// MCP server catalog. Empty until the first server is released: /mcp/ shows a
// "coming soon" section and switches to server cards once this list has an entry.
//
// This file is published. Only list public endpoints, and describe how people
// authenticate without including keys, tokens or internal hostnames.
//
// Example entry:
// {
//   id: 'example-server',
//   name: 'Example Server',
//   description: 'One or two sentences on what it connects to.',
//   category: 'Databases',
//   status: 'Beta',                                   // see STATUSES in schema.mjs
//   version: '0.1.0',                                 // or null
//   capabilities: ['Tools', 'Resources'],
//   authentication: 'OAuth 2.1',                      // or 'None'
//   endpointUrl: 'https://mcp.astroadept.com/example', // or null
//   documentationUrl: null,
//   repositoryUrl: null,
// }

import { validate } from './schema.mjs';

export const mcpServers = validate('mcpServer', []);
