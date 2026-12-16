import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.
 */

const sidebars: SidebarsConfig = {
  docsSidebar: [
    {
      type: "category",
      label: "📖 Overview",
      collapsed: false,
      items: [
        "Overview/introduction",
        "Overview/reference-scenario",
        "Overview/system-architecture",
        "Overview/lifecycle",
        "Overview/digital-twin",
        "Overview/repositories",
        "Overview/security-model",
        "Overview/glossary",
        "Overview/project-status",
        "Overview/ci-cd",
        "Overview/documentation-workflow",
      ],
    },
    {
      type: "category",
      label: "🛡️ Welcome",
      collapsed: false,
      items: ["Infra/architecture"], // Vision/Architecture as landing
    },
    {
      type: "category",
      label: "🚀 Getting Started",
      items: [
        "Infra/getting-started",
        "Infra/kubernetes",
        "Agent/install-infrastructure",
        "Dashboard/quickstart",
      ],
    },
    {
      type: "category",
      label: "🧠 Core Concepts",
      items: [
        "Brain/workflows", // Temporal
        "Brain/multi-tenancy",
        "Brain/neo4j-graph",
      ],
    },
    {
      type: "category",
      label: "🏗️ Services",
      items: [
        {
          type: "category",
          label: "API Gateway",
          items: ["API/endpoints", "API/authentication"],
        },
        {
          type: "category",
          label: "Brain Orchestrator",
          items: [
            "Brain/workflows",
            "Brain/multi-tenancy",
            "Brain/neo4j-graph",
            "Brain/database",
            "Brain/llm-payloads",
          ],
        },
        {
          type: "category",
          label: "Agent Crew (CrewAI)",
          items: ["Agent-Crew/architecture", "Agent-Crew/quickstart"],
        },
        {
          type: "category",
          label: "Dashboard",
          items: [
            "Dashboard/architecture",
            "Dashboard/quickstart",
            "Dashboard/telemetry",
          ],
        },
        {
          type: "category",
          label: "Infrastructure Agent",
          items: [
            "Agent/architecture",
            "Agent/quickstart",
            "Agent/install-infrastructure",
            "Agent/token-format",
            "Agent/api",
            "Agent/telemetry",
          ],
        },
        {
          type: "category",
          label: "Workers",
          items: [
            "Worker-Pentest/architecture",
            "Worker-Pentest/quickstart",
            "Worker-Pentest/telemetry",
            "Worker-Deployer/architecture",
            "Worker-Deployer/api",
            "Worker-Deployer/quickstart",
            "Worker-Deployer/telemetry",
            "Worker-Fixer/architecture",
            "Worker-Fixer/api",
            "Worker-Fixer/quickstart",
            "Worker-Fixer/telemetry",
            "Worker-Ingest/architecture",
            "Worker-Ingest/quickstart",
            "Worker-Ingest/telemetry",
          ],
        },
        {
          type: "category",
          label: "Proto Contracts",
          items: ["Proto/architecture", "Proto/quickstart", "Proto/telemetry"],
        },
        {
          type: "category",
          label: "Landing Page",
          items: [
            "Landing-Page/architecture",
            "Landing-Page/quickstart",
            "Landing-Page/telemetry",
          ],
        },
      ],
    },
    {
      type: "category",
      label: "🔐 Security & Infra",
      items: [
        "Infra/gitops-argocd",
        "Infra/cilium-network",
        "Infra/gvisor-sandbox",
        "Infra/security-mtls",
        "Infra/infrastructure-keda",
        "Infra/email-configuration",
      ],
    },
  ],
  apiSidebar: [
    {
      type: "category",
      label: "Aegis AI Gateway API",
      link: {
        type: "generated-index",
        title: "Aegis AI Gateway API",
        description:
          "Official REST & SSE API Reference for the Aegis AI Control Plane.",
        slug: "/category/aegis-api",
      },
      items: require("./docs/Swagger-API/sidebar.ts"),
    },
  ],
};

export default sidebars;
