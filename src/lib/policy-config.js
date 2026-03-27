const COMMON_WRITING_RULES = [
  "Write in clear, formal legal English suitable for a startup or digital product.",
  "Do not use placeholders such as [Company], [Date], or TBD.",
  "Use numbered sections and descriptive headings.",
  "Tailor clauses to the provided product type, data collection, payment handling, and country.",
  "If a legal detail depends on missing information, use a conservative, broadly applicable clause instead of omitting the topic.",
  "Do not mention laws or frameworks unless the clause actually matches the described business activity.",
  "End with a brief notice that the document was AI-generated and should be reviewed by legal counsel.",
];

const POLICY_BLUEPRINTS = {
  "Terms of Service": {
    purpose: "website or app terms governing access, acceptable use, accounts, billing, and liability",
    requiredSections: [
      "Acceptance of Terms",
      "Eligibility and Accounts",
      "Service Description",
      "Acceptable Use",
      "Intellectual Property",
      "Payments and Billing",
      "Termination",
      "Disclaimers",
      "Limitation of Liability",
      "Indemnification",
      "Governing Law",
      "Contact Information",
    ],
    clausePatterns: [
      "For SaaS products, include account suspension, service availability, and subscription renewal language.",
      "If payments are handled, include fees, billing authority, refunds if applicable, and non-payment consequences.",
      "If user data is collected, reference the Privacy Policy and state that users are responsible for lawful use of the service.",
    ],
  },
  "Privacy Policy": {
    purpose: "privacy notice describing data collection, use, sharing, retention, and user rights",
    requiredSections: [
      "Introduction",
      "Information We Collect",
      "How We Use Information",
      "Legal Bases or Permitted Uses",
      "Cookies and Analytics",
      "How We Share Information",
      "Data Retention",
      "Security",
      "International Transfers",
      "Your Rights and Choices",
      "Children's Privacy",
      "Contact Information",
    ],
    clausePatterns: [
      "If user data is collected, distinguish information provided directly by users from technical or usage data.",
      "If payments are handled, mention payment processors and note that card data is handled by third-party processors where applicable.",
      "If analytics are implied, include cookies, device information, log data, and opt-out language where broadly applicable.",
    ],
  },
  "Cookie Policy": {
    purpose: "cookie and tracking disclosure for websites and apps using analytics, preferences, or marketing tools",
    requiredSections: [
      "What Are Cookies",
      "Types of Cookies We Use",
      "Why We Use Cookies",
      "Third-Party Cookies",
      "Managing Cookie Preferences",
      "Updates to This Policy",
      "Contact Information",
    ],
    clausePatterns: [
      "Explain strictly necessary, analytics, functionality, and advertising cookies only if relevant.",
      "If the product collects user data, align the cookie explanation with analytics or account functionality.",
    ],
  },
  "Refund Policy": {
    purpose: "refund terms for paid software, subscriptions, or digital services",
    requiredSections: [
      "Overview",
      "Eligibility for Refunds",
      "Non-Refundable Items or Services",
      "Subscription Billing",
      "How to Request a Refund",
      "Processing Times",
      "Chargebacks",
      "Contact Information",
    ],
    clausePatterns: [
      "If payments are handled, define when subscription fees renew and whether partial refunds are available.",
      "For digital products, state when access or usage makes a purchase non-refundable if that matches the business model.",
    ],
  },
  Disclaimer: {
    purpose: "general legal disclaimer limiting reliance, warranties, and liability",
    requiredSections: [
      "General Information",
      "No Professional Advice",
      "Accuracy and Completeness",
      "Third-Party Links or Services",
      "Limitation of Liability",
      "Contact Information",
    ],
    clausePatterns: [
      "State that content is for general informational purposes and should not be solely relied upon.",
      "If the product relates to legal, financial, or health topics, explicitly disclaim professional advice.",
    ],
  },
  EULA: {
    purpose: "software license agreement covering permitted use, restrictions, termination, and ownership",
    requiredSections: [
      "License Grant",
      "Restrictions",
      "Ownership",
      "Updates and Support",
      "User Responsibilities",
      "Termination",
      "Disclaimer of Warranties",
      "Limitation of Liability",
      "Governing Law",
      "Contact Information",
    ],
    clausePatterns: [
      "For mobile or SaaS software, define a limited, revocable, non-transferable license.",
      "Include restrictions on reverse engineering, resale, sublicensing, and unlawful use.",
    ],
  },
};

function buildExamples(policyType) {
  switch (policyType) {
    case "Terms of Service":
      return [
        "Example pattern: a strong Acceptable Use section lists prohibited misuse, abuse, interference, and unlawful conduct in concise bullet-like clauses.",
        "Example pattern: a payment section states billing frequency, when fees are due, and the provider's right to suspend for non-payment.",
      ];
    case "Privacy Policy":
      return [
        "Example pattern: data collection sections separate account details, communications, payment information handled by processors, and device/usage data.",
        "Example pattern: user rights sections explain access, correction, deletion, and contact methods without promising rights that may not apply in every jurisdiction.",
      ];
    case "Refund Policy":
      return [
        "Example pattern: refund eligibility sections define a time window, required request channel, and exclusions once digital services are substantially consumed.",
        "Example pattern: chargeback language reserves the right to suspend access during disputed transactions.",
      ];
    default:
      return [
        "Example pattern: headings should be concrete, operational, and easy to scan.",
        "Example pattern: each section should state the rule first, then any exceptions or process details.",
      ];
  }
}

export function buildPolicyPrompt(input) {
  const blueprint =
    POLICY_BLUEPRINTS[input.policyType] || POLICY_BLUEPRINTS["Terms of Service"];

  const businessFacts = [
    `Product Name: ${input.productName}`,
    `Company Name: ${input.companyName}`,
    `Product Description: ${input.productDescription}`,
    `Product Type: ${input.productType}`,
    `Country of Operation: ${input.country}`,
    `Contact Email: ${input.contactEmail}`,
    `Collects User Data: ${input.collectsUserData ? "Yes" : "No"}`,
    `Handles Payments: ${input.handlesPayments ? "Yes" : "No"}`,
  ];

  return [
    `You are a senior legal operations writer drafting a production-ready ${input.policyType}.`,
    `Document purpose: ${blueprint.purpose}.`,
    "",
    "Business facts:",
    ...businessFacts.map((fact) => `- ${fact}`),
    "",
    "Required writing rules:",
    ...COMMON_WRITING_RULES.map((rule) => `- ${rule}`),
    "",
    `Required sections for this ${input.policyType}:`,
    ...blueprint.requiredSections.map((section, index) => `${index + 1}. ${section}`),
    "",
    "Clause guidance:",
    ...blueprint.clausePatterns.map((pattern) => `- ${pattern}`),
    "",
    "Reference drafting patterns:",
    ...buildExamples(input.policyType).map((example) => `- ${example}`),
    "",
    "Output requirements:",
    "- Return only the completed policy text.",
    "- Use the provided company and product details naturally throughout the document.",
    "- Make the policy polished, internally consistent, and immediately usable for a startup launch.",
  ].join("\n");
}
