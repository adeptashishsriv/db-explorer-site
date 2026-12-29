// Product catalog: the single source for product cards, the Products menu,
// the footer, the open source page, contact options, the sitemap and llms.txt.
//
// To add a product, copy an entry, edit it, and run `npm run build`.
// Fields and allowed values are defined in schema.mjs.

import { validate } from './schema.mjs';
import { release } from './db-explorer.mjs';

export const products = validate('product', [
  {
    id: 'db-explorer',
    name: 'DB Explorer',
    slug: 'db-explorer',
    category: 'Developer Tools',
    subcategory: 'Open Source',
    type: 'Desktop application',
    status: 'Active',
    featured: true,
    shortDescription:
      'A free, open-source database management tool designed to simplify database exploration, SQL development, and database administration.',
    detailedDescription:
      'A desktop SQL client for Windows, macOS and Linux. Connect to PostgreSQL, MySQL, Oracle, SQL Server, SQLite and DynamoDB, write SQL with AI assistance, explore schemas visually and monitor health from one interface.',
    features: [
      'Multi-database connectivity',
      'AI-assisted SQL generation',
      'Visual schema exploration',
      'Database health monitoring',
      'Query execution and management',
    ],
    image: {
      src: '/images/products/db-explorer-app-800.webp',
      alt: 'DB Explorer showing a schema tree, a SQL query, its execution plan and the AI SQL generator',
      width: 800,
      height: 420,
    },
    internalUrl: '/products/db-explorer/',
    externalUrl: null,
    // The public GitHub repository still carries an end-user licence that differs
    // from the Apache 2.0 licence stated on this site. Set the URL here once
    // the repository's licence file has been updated.
    repositoryUrl: null,
    downloadUrl: release.latestUrl,
    documentationUrl: '/products/db-explorer/#documentation',
    openSource: {
      license: 'Apache License 2.0',
      sourceAccess: 'Source code is available on request by email.',
      contributing:
        'There is no public contribution guide yet. To report a problem, suggest a feature or offer a change, send an email.',
    },
  },
  {
    id: 'sur-sangam-sangeet',
    name: 'Sur Sangam Sangeet Kala Kendra',
    slug: 'sur-sangam-sangeet',
    category: 'Education',
    subcategory: 'Music',
    type: 'Website',
    status: 'Active',
    featured: true,
    shortDescription:
      'A digital platform for an Indian classical music school, helping students explore music education, courses, and cultural learning opportunities.',
    detailedDescription:
      'The online home of a music school in Jaunpur, Uttar Pradesh. Students can read about courses in vocal music, tabla, harmonium, bansuri, dholak and guitar, see how the diploma levels work, and send an inquiry.',
    features: [
      'Course information by instrument and level',
      'Prayag Sangeet Samiti diploma overview',
      'Performances, events and gallery',
      'Inquiry and enrollment contact',
    ],
    image: {
      src: '/images/products/sur-sangam-sangeet-800.webp',
      alt: 'Sur Sangam Sangeet Kala Kendra home page with its Hindi title on a deep red and saffron background',
      width: 800,
      height: 420,
    },
    internalUrl: null,
    externalUrl: 'https://sursangamsangeet.com',
    repositoryUrl: null,
    downloadUrl: null,
    documentationUrl: null,
    openSource: null,
  },
  {
    id: 'toran-cards',
    name: 'Toran Cards',
    slug: 'toran-cards',
    category: 'Creative Tools',
    subcategory: 'Digital Invitations',
    type: 'Web application',
    status: 'Active',
    featured: true,
    shortDescription:
      'A digital invitation platform focused on creating and personalizing invitation cards for special occasions.',
    detailedDescription:
      'Pick a design for a wedding, birthday, festival or other occasion, edit it in the browser, then print it or share it. You can design and download without an account.',
    features: [
      'Templates grouped by occasion',
      'Text, color and image editing in the browser',
      'Print-ready PDF and image downloads',
      'English and Devanagari typefaces',
    ],
    image: {
      src: '/images/products/toran-cards-800.webp',
      alt: 'Toran Cards home page with a row of haldi, New Year and wedding invitation designs',
      width: 800,
      height: 420,
    },
    internalUrl: null,
    externalUrl: 'https://torancards.com',
    repositoryUrl: null,
    downloadUrl: null,
    documentationUrl: null,
    openSource: null,
  },
  {
    id: 'satellite-tracker',
    name: 'Satellite Tracker',
    slug: 'satellite-tracker',
    category: 'Education',
    subcategory: 'Space',
    type: 'Web application',
    status: 'Beta',
    featured: true,
    shortDescription:
      'A free tool that shows which satellites you can see from your city, including the International Space Station, and where to look.',
    detailedDescription:
      'Choose a city to get viewing times, directions and a sky chart for each pass, and follow about 150 bright satellites on a live globe. Short notes explain what you are seeing. It runs in the browser, with no account.',
    features: [
      'Viewing times and directions for your city',
      'Live globe with about 150 satellites',
      'Sky chart for every pass',
      'Plain explanations of how orbits work',
    ],
    image: {
      src: '/images/products/satellite-tracker-800.webp',
      alt: 'Satellite Tracker showing the next space station pass over Toronto beside a globe with live satellites',
      width: 800,
      height: 420,
    },
    internalUrl: '/products/satellite-tracker/',
    externalUrl: null,
    repositoryUrl: null,
    downloadUrl: null,
    documentationUrl: null,
    openSource: null,
  },
]);

export const featuredProducts = products.filter((p) => p.featured);
export const openSourceProducts = products.filter((p) => p.openSource);

/** Where a product's name should lead: its page here, or its own site. */
export const productHref = (p) => p.internalUrl ?? p.externalUrl;
