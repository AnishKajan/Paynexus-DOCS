import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import HomepageFeatures from '@site/src/components/HomepageFeatures';

import Heading from '@theme/Heading';
import styles from './index.module.css';

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <div className={styles.heroInner}>
          <div className={styles.heroLeft}>
            <div className={styles.logoRow}>
              <img
                src="/paynexus_favicon/favicon-32x32.png"
                alt="Paynexus favicon"
                className={styles.logoIcon}
              />
              <span className={styles.logoText}>Paynexus</span>
              <span className={styles.logoPill}>Docs</span>
            </div>

            <Heading as="h1" className={styles.heroTitle}>
              Payment infrastructure
              <br />
              for the AI era.
            </Heading>

            <p className={styles.heroSubtitle}>
              Compliance-first. AI-native. Built for agents, developers, and the next
              generation of global commerce using Paynexus as Merchant of Record.
            </p>

            <div className={styles.ctaRow}>
              <Link className={clsx('button button--lg', styles.primaryCta)} to="/">
                Start Building
              </Link>
              <Link
                className={clsx('button button--outline button--lg', styles.secondaryCta)}
                to="/architecture">
                View Architecture
              </Link>
            </div>

            <div className={styles.metricsRow}>
              <div className={styles.metric}>
                <span className={styles.metricLabel}>UPTIME SLA</span>
                <span className={styles.metricValue}>99.97%</span>
              </div>
              <div className={styles.metric}>
                <span className={styles.metricLabel}>LATENCY P99</span>
                <span className={styles.metricValue}>&lt; 120ms</span>
              </div>
              <div className={styles.metric}>
                <span className={styles.metricLabel}>GNN ACCURACY</span>
                <span className={styles.metricValue}>AUC 0.94</span>
              </div>
              <div className={styles.metric}>
                <span className={styles.metricLabel}>COUNTRIES</span>
                <span className={styles.metricValue}>180+</span>
              </div>
            </div>
          </div>
          <div className={styles.heroRight}>
            <div className={styles.heroCard}>
              <div className={styles.heroBadgeRow}>
                <span className={styles.heroBadge}>IBM watsonx</span>
                <span className={styles.heroBadge}>GraphSAGE GNN</span>
                <span className={styles.heroBadge}>MCP Integration</span>
              </div>
              <pre className={styles.heroCode}>
{`POST /v1/checkout/sessions
Authorization: Bearer pnx_test_***
Content-Type: application/json

{
  "amount": 1999,
  "currency": "USD",
  "line_items": [
    {
      "sku": "ai-agent-seat",
      "name": "AI Agent Seat",
      "quantity": 1
    }
  ],
  "metadata": {
    "origin": "claude-code",
    "experiment_id": "exp_2025_10_pricing_v3"
  }
}`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default function Home() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={`Paynexus Docs`}
      description={siteConfig.tagline}>
      <HomepageHeader />
      <main>
        <HomepageFeatures />
      </main>
    </Layout>
  );
}
