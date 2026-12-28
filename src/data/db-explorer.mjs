// Content for /products/db-explorer/. The visible FAQ and the FAQ structured
// data are both generated from `faq`, so they cannot drift apart.

import { site } from '../site.config.mjs';

const FILES = 'https://sourceforge.net/projects/db-explorer/files';
const VERSION = '3.4.0';

// New release: change VERSION, `date`, `label` and the sizes, add an entry to
// `releaseNotes`, then run `npm run build` and `npm run check:links`.
// SourceForge moves old files to /Archive, so links to old versions stop working.
export const release = {
  version: VERSION,
  date: '2026-12-24',
  label: 'December 2026',
  latestUrl: `${FILES}/latest/download`,
  windows: { url: `${FILES}/db-explorer-${VERSION}-with-jvm-win64.zip/download`, size: '77.8 MB' },
  other: { url: `${FILES}/db-explorer-${VERSION}.zip/download`, size: '46.5 MB' },
  jar: `db-explorer-${VERSION}.jar`,
};

export const links = {
  project: 'https://sourceforge.net/projects/db-explorer/',
  forum: 'https://db-explorer.sourceforge.net/',
  handbook: `${FILES}/USER_HANDBOOK.pdf/download`,
  java: 'https://adoptium.net/',
  partiqlGuide: '/blog/query-dynamodb-with-partiql.html',
  whyPost: '/blog/post.html?slug=DVGKtOvVBOlQaMG9xZd6',
  blog: '/blog/',
};

export const videoId = '_NXphANViKM';

export const metaDescription =
  'DB Explorer is a free, open source desktop SQL client for Windows, macOS and Linux. Query PostgreSQL, MySQL, Oracle, SQL Server, SQLite and DynamoDB, with AI SQL generation, ER diagrams and a health dashboard.';

export const features = [
  { icon: 'sparkles', name: 'AI SQL Generator', text: 'Describe what you need in plain English. The AI knows your schema and writes ready-to-run SQL.', tag: 'OpenAI · Claude · DeepSeek · Gemini' },
  { icon: 'tree', name: 'Schema Explorer', text: 'Browse schemas, tables, views, sequences, indexes, functions, and procedures in a tree.', tag: 'Right-click quick actions' },
  { icon: 'network', name: 'Schema Diagrams', text: 'Interactive ER diagrams with drag, zoom, and auto-layout. Export as PNG or Mermaid.', tag: 'Visual database design' },
  { icon: 'trending', name: 'Execution Plans', text: 'Database-native explain plans. Interactive trees for PostgreSQL, color-coded tables for MySQL.', tag: 'Performance tuning' },
  { icon: 'activity', name: 'Health Dashboard', text: 'Active sessions, cache hit ratio, lock waits, running queries, and JVM memory in real time.', tag: 'Auto-refresh monitoring' },
  { icon: 'terminal', name: 'Multi-Tab Query Editor', text: 'Syntax highlighting, auto-complete, undo/redo. Each tab gets its own connection.', tag: 'Ctrl+Enter to run' },
  { icon: 'zap', name: 'Fast Results', text: 'Instant results even on millions of rows. Scroll to load more — no fixed row limit.', tag: 'Lazy loading' },
  { icon: 'list', name: 'Activity Log', text: 'Built-in log panel tracks every query, connection event, and error. Scroll back to debug issues fast.', tag: 'Full audit trail' },
  { icon: 'upload', name: 'Data Export', text: 'Export as DDL, INSERT, UPDATE, or CSV. Streams to disk — handles large tables easily.', tag: 'Bulk export' },
  { icon: 'plug', name: 'Connection & AI Manager', text: 'Save and organize DB connections with one-click connect. Configure multiple AI providers — switch between OpenAI, Claude, DeepSeek, or Gemini anytime.', tag: 'Connections + AI config' },
  { icon: 'link', name: 'Custom JDBC Drivers', text: 'Load any JDBC driver JAR to connect to databases not built in. Full flexibility.', tag: 'Any JDBC database' },
  { icon: 'lock', name: 'Encrypted Credentials', text: 'Connection passwords are encrypted at rest. Your credentials stay safe on disk.', tag: 'Secure storage' },
  { icon: 'refresh', name: 'Self-Update', text: 'Check for new versions from the Help menu. Downloads and installs updates automatically.', tag: 'One-click update' },
  { icon: 'monitor', name: 'Cross-Platform', text: 'Runs on Windows, macOS, and Linux. Just a single JAR — no installer needed.', tag: 'Java 17+' },
  { icon: 'palette', name: '13 Themes', text: 'Switch instantly: Flat Dark, Darcula, Ocean Blue, Forest Green, Sunset Purple, and more.', tag: 'Remembered across restarts' },
  { icon: 'help', name: 'Built-in Help Guide', text: 'Tabbed help dialog covering user guide, DB connections, AI config, health dashboard, and themes.', tag: 'Always accessible' },
];

export const screenshots = [
  { base: 'db-explorer-app', width: 1918, height: 1006, label: 'Query Editor & Results', alt: 'DB Explorer main application window showing query editor and results' },
  { base: 'db-explorer-schema', width: 1225, height: 1000, label: 'Schema Diagram', alt: 'DB Explorer schema diagram showing ER relationships' },
  { base: 'db-explorer-ai', width: 1918, height: 1005, label: 'AI Assistant Setup', alt: 'DB Explorer AI assistant configuration' },
];

export const databases = ['PostgreSQL', 'MySQL', 'Oracle', 'SQL Server', 'SQLite', 'DynamoDB', 'Any JDBC'];

export const steps = [
  { name: 'Download and unzip', text: 'There is no installer. The Windows download includes Java; on macOS and Linux you need Java 17 or newer.' },
  { name: 'Add a connection', text: 'Click + and choose your database. Passwords are encrypted and stay on your own computer.' },
  { name: 'Browse and query', text: 'Explore the schema tree, write SQL in tabs, or describe the query and let the AI draft it with your own API key.' },
  { name: 'Diagram, compare, export', text: 'Draw ER diagrams, compare two schemas, check health, and export results as CSV or SQL.' },
];

export const shortcuts = [
  [['Ctrl', 'Enter'], 'Run query'],
  [['Ctrl', 'Space'], 'Auto-complete'],
  [['Ctrl', 'F'], 'Find in editor'],
  [['Ctrl', '/'], 'Comment/uncomment'],
  [['Ctrl', 'Z'], 'Undo'],
  [['Ctrl', 'Y'], 'Redo'],
];

export const releaseNotes = [
  {
    version: '3.4.0',
    title: "What's new in v3.4.0",
    items: [
      'Generate INSERT or UPDATE statements from any query result: right-click the grid and choose Export Results',
      'The target table, including its schema, is filled in from your query',
      'Combine rows into batched INSERTs, or write one INSERT per row',
      'UPDATE statements match on the primary key when a single-table query returns it',
    ],
  },
  {
    version: '3.3.2',
    title: 'Added in v3.3.2',
    items: [
      'Schema comparison tool: compare tables, columns, indexes and constraints side by side',
      'Generate SQL sync scripts for PostgreSQL, MySQL, SQL Server and Oracle',
      'Query tabs are restored and reconnect automatically on restart',
      'CSV export uses the exact SQL that produced the displayed results',
      "AI assistant is bound to the connected database's schema",
    ],
  },
];

// Answers may use [text](url) links.
export const faq = [
  { q: 'What is DB Explorer?', a: 'DB Explorer is a free desktop database client made by AstroAdept AI Labs. It lets developers, DBAs and data analysts write and run SQL, browse schemas, draw ER diagrams, compare schemas and monitor database health from one application on Windows, macOS and Linux.' },
  { q: 'Is DB Explorer free and open source?', a: `Yes. DB Explorer is free to download and use, with no subscription. It is open source under the Apache License 2.0, and the source code is available on request: email [${site.email}](mailto:${site.email}).` },
  { q: 'Which databases does DB Explorer support?', a: 'PostgreSQL, MySQL, Oracle, SQL Server, SQLite and Amazon DynamoDB, plus any JDBC-compatible database through a custom driver. Drivers for PostgreSQL, MySQL, Oracle, SQL Server and SQLite are included, and DynamoDB uses your AWS credentials.' },
  { q: 'Can I query DynamoDB from a desktop GUI?', a: `Yes. DB Explorer connects to Amazon DynamoDB alongside relational databases, so you can work with DynamoDB tables and SQL databases in the same application. See [how to query DynamoDB with PartiQL](${links.partiqlGuide}).` },
  { q: 'Does DB Explorer need Java?', a: `On Windows 64-bit, no: the Windows download includes Java. On macOS and Linux, DB Explorer needs Java 17 or newer (JDK 21 recommended), which you can get from [Eclipse Temurin](${links.java}).` },
  { q: 'How does the AI SQL generator work?', a: 'You describe the query you want in plain English, and DB Explorer uses your database schema as context to generate SQL with your real table and column names. You choose the AI provider: OpenAI, Claude, Gemini, DeepSeek or a custom one, using your own API key.' },
  { q: 'How is DB Explorer different from DBeaver?', a: 'DBeaver is a larger, longer-established database tool. DB Explorer is a lighter single-JAR client that puts AI SQL generation, DynamoDB access, ER diagrams, schema comparison and a live health dashboard in one free application.' },
  { q: 'How are my connection passwords stored?', a: 'Connection passwords are encrypted with AES-256 and stored on your own computer.' },
  { q: 'Is AstroAdept an astrology site?', a: 'No. AstroAdept AI Labs is a software maker, and this page on astroadept.com is the official home of DB Explorer.' },
];
