// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import {themes as prismThemes} from 'prism-react-renderer';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Paynexus Docs',
  tagline: 'AI-native Merchant of Record infrastructure for autonomous agents.',
  favicon: '/paynexus_favicon/favicon.ico',

  future: {
    v4: true,
  },

  url: 'https://paynexus.dev',
  baseUrl: '/',

  organizationName: 'AnishKajan',
  projectName: 'Paynexus-DOCS',

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  staticDirectories: ['static', '../public'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl:
            'https://github.com/AnishKajan/Paynexus-DOCS/edit/main/site/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/social-card.jpg',
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: true,
        respectPrefersColorScheme: false,
      },
      navbar: {
        title: 'Paynexus',
        logo: {
          alt: 'Paynexus logo',
          src: 'img/paynexus-orb.png',
        },
        items: [
          {
            type: 'doc',
            docId: 'intro',
            position: 'left',
            label: 'Docs',
          },
          {
            type: 'doc',
            docId: 'architecture',
            position: 'left',
            label: 'Architecture',
          },
          {
            to: '/api/overview',
            label: 'API',
            position: 'left',
          },
          {
            href: 'https://github.com/AnishKajan/Paynexus-DOCS',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Intro',
                to: '/',
              },
              {
                label: 'Architecture',
                to: '/architecture',
              },
              {
                label: 'MCP Integration',
                to: '/mcp-integration',
              },
              {
                label: 'GNN Compliance',
                to: '/gnn-compliance',
              },
            ],
          },
          {
            title: 'Product',
            items: [
              {
                label: 'Landing Page',
                href: 'https://paynexus.dev',
              },
            ],
          },
          {
            title: 'Community',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/AnishKajan/Paynexus-DOCS',
              },
            ],
          },
        ],
        copyright: `© ${new Date().getFullYear()} Paynexus. All rights reserved.`,
      },
      prism: {
        theme: prismThemes.dracula,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['rust', 'bash', 'json'],
      },
      docs: {
        sidebar: {
          hideable: false,
        },
      },
      metadata: [
        {
          name: 'theme-color',
          content: '#000000',
        },
      ],
    }),
};

export default config;
