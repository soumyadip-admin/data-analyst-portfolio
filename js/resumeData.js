/**
 * Verified biography, schooling, career timeline, skills matrix, and rich
 * project case studies for Soumyadip Sarkar — sourced directly from his
 * resume (sam-career-studio/resume_engine.py) and public GitHub READMEs.
 */

export const PROFILE = {
  name: "Soumyadip Sarkar",
  role: "Data Analyst",
  tagline: "I test whether a pattern is real before claiming it.",
  location: "Bangalore & Kolkata, India",
  languages: ["English", "Bengali", "Hindi"],
  email: "soumyadipsarkar2106@gmail.com",
  github: "https://github.com/soumyadip-admin",
  linkedin: "https://www.linkedin.com/in/soumyadip-sarkar-1169aa131",
  flagshipUrl: "https://monsoon-to-plate.onrender.com",
  summary:
    "Data Analyst transitioning from customer operations into building automated, "
    + "reproducible data pipelines and honest statistical analysis. From five years "
    + "handling live customer operations at Startek, Alorica, and Teleperformance, "
    + "I learned to strip away jargon and give decision-makers clear, reliable numbers.",
  flagshipHighlight:
    "Joined 62 years of ERA5 satellite rainfall to 216,151 Indian WFP market prices "
    + "across lags 0–8 months. Of 21 commodities tested, only onions survive a "
    + "Bonferroni correction — significant in 61 of 63 markets (sign test p = 4e-16).",
};

export const EDUCATION = [
  {
    degree: "Bachelor in Hospitality Management (BHSM)",
    school: "Guru Nanak Institute of Hotel Management, Kolkata",
    dates: "Jun 2016 – Dec 2019",
    details:
      "Built a strong foundation in operations management, service excellence, "
      + "structured record-keeping, and communicating clearly under high-pressure, "
      + "customer-facing environments.",
  },
];

export const CERTIFICATIONS = [
  {
    title: "Google Data Analytics Professional Certificate",
    issuer: "Coursera / Google",
    dates: "Jun 2025 – Dec 2025",
    focus: "Data cleaning, SQL, R programming, Tableau, visualization & capstone analytics.",
  },
  {
    title: "Microsoft Excel – Beginner to Advanced",
    issuer: "Udemy",
    dates: "Jan 2025 – May 2025",
    focus: "Pivot Tables, VLOOKUP/XLOOKUP, Power Query, Macros & workflow automation.",
  },
  {
    title: "Accenture Data Analytics & Visualization Simulation",
    issuer: "Forage / Accenture",
    dates: "Dec 2024 – Jan 2025",
    focus: "End-to-end client brief analysis, data modeling, visual storytelling & executive decks.",
  },
  {
    title: "Power BI Workshop & Dashboarding",
    issuer: "Office Master",
    dates: "Aug 2024",
    focus: "Interactive KPI dashboards, DAX calculated fields, measures & performance tracking.",
  },
  {
    title: "Morgan Stanley Excel Proficiency Certificate",
    issuer: "Morgan Stanley",
    dates: "2025",
    focus: "Industry-standard spreadsheet validation, modeling & financial reporting accuracy.",
  },
  {
    title: "Google Cybersecurity Professional Certificate",
    issuer: "Coursera / Google",
    dates: "2025",
    focus: "Linux, SQL security queries, networks, threat detection & Python task automation.",
  },
];

export const EXPERIENCE = [
  {
    role: "Senior Operations Executive",
    company: "Startek, Bangalore",
    dates: "Dec 2025 – Sep 2026",
    bullets: [
      "Supported internet, TV, and mobile customers by resolving billing, technical, and account issues accurately.",
      "Processed service activations, plan changes, and upgrades while maintaining strict CRM logging and QA compliance.",
      "Met sales & retention targets by matching customer usage patterns to suitable plans and add-ons.",
    ],
  },
  {
    role: "Customer Experience Agent",
    company: "Alorica, Bangalore",
    dates: "Sep 2024 – Jul 2025",
    bullets: [
      "Managed and validated 1,000+ customer records across Excel and CRM systems, keeping data structured and audit-ready.",
      "Investigated recurring data discrepancies using root-cause analysis, improving overall data quality by 15%.",
      "Prepared management reports and performance summaries used for operational decision-making.",
    ],
  },
  {
    role: "Customer Service Associate – Non Voice",
    company: "Teleperformance, Kolkata",
    dates: "Aug 2023 – Dec 2023",
    bullets: [
      "Maintained structured customer interaction records in a relational tracking database for quality assurance.",
      "Compiled and formatted operational performance datasets to support process-improvement reviews.",
      "Assisted with data entry validation and organization of daily QA performance trackers.",
    ],
  },
  {
    role: "Technical Documentation & Data Analysis",
    company: "Academic Content Writer, Kolkata",
    dates: "Jan 2021 – Aug 2023",
    bullets: [
      "Authored clear technical documentation and analytical presentations translating complex quantitative concepts for non-technical readers.",
      "Strengthened structured research, evidence-first writing, and executive data storytelling.",
    ],
  },
];

export const SKILL_CATEGORIES = [
  {
    id: "excel-bi",
    shortLabel: "Excel & Power BI",
    iconColor: 0xffc470,
    tag: "Reporting, Spreadsheets & BI",
    title: "Advanced Excel, Power BI & Tableau",
    summary:
      "Designing automated executive KPI dashboards and performance suites. Reduced manual "
      + "monthly reporting time by 30% via Excel macros and query optimization, backed by "
      + "99.5% data-validation accuracy.",
    skills: [
      "Advanced Excel",
      "Pivot Tables",
      "VLOOKUP / XLOOKUP",
      "Power Query",
      "Excel Macros & Automation",
      "Power BI (DAX & Measures)",
      "Tableau",
      "KPI Dashboard Design",
      "MIS & Performance Reporting",
    ],
  },
  {
    id: "sql-db",
    shortLabel: "SQL & Databases",
    iconColor: 0x7dd3fc,
    tag: "Data Engineering & Warehousing",
    title: "SQL, SQLite & Data Quality",
    summary:
      "Transforming raw, messy datasets into clean relational schemas using complex joins, "
      + "aggregations, CTEs, and window functions. Built validation rules, audit trails, and "
      + "query-optimization workflows cutting report generation time by 25%.",
    skills: [
      "SQL",
      "SQLite",
      "SQL Joins & CTEs",
      "Window Functions",
      "Relational Schema Design",
      "ETL Processes",
      "Data Cleaning & Validation",
      "Data Quality Auditing",
      "Database Management",
    ],
  },
  {
    id: "python-r",
    shortLabel: "Python, R & Stats",
    iconColor: 0xf9a8d4,
    tag: "Programming & Statistical Rigor",
    title: "Python, R & Statistical Analysis",
    summary:
      "Building reproducible analytical scripts and rigorous statistical tests so findings "
      + "hold up under scrutiny — from Bonferroni multiple-testing corrections and sign tests "
      + "to RFM customer segmentation and regression modeling.",
    skills: [
      "Python",
      "Pandas & NumPy",
      "R Programming",
      "tidyverse / dplyr / ggplot2",
      "Exploratory Data Analysis (EDA)",
      "Hypothesis & Sign Testing",
      "Bonferroni Correction",
      "Regression & ANOVA",
      "RFM Segmentation",
    ],
  },
  {
    id: "automation",
    shortLabel: "Live Pipelines",
    iconColor: 0x6ee7b7,
    tag: "Self-Updating Open-Data Systems",
    title: "Automation, APIs & Deployed Apps",
    summary:
      "Shipping real tools that stay alive without babysitting: nightly GitHub Actions ETL "
      + "jobs, open-data API ingestion (ERA5, WFP HDX, Indian mandi data), Flask web apps, "
      + "and PWAs deployed to Render and GitHub Pages.",
    skills: [
      "GitHub Actions (CI/CD)",
      "Flask Web Apps",
      "Open-Data REST APIs",
      "Automated Testing (pytest)",
      "Progressive Web Apps (PWA)",
      "Render & GitHub Pages",
      "CRM Operations & Root-Cause Analysis",
      "Technical Documentation & Storytelling",
    ],
  },
];

/**
 * Rich, verified case-study enrichments for all 10 existing GitHub repositories
 * (pulled directly from each repository's real README). Any brand-new repo pushed
 * in the future automatically falls back to its live GitHub description/README.
 */
export const PROJECT_DETAILS = {
  "monsoon-to-plate": {
    subtitle: "Flagship Climate × Food-Price Statistical Pipeline",
    overview:
      "Rain falls on a field in India — months later, household grocery bills move. "
      + "Monsoon to Plate joins 62 years of ERA5 satellite rainfall measured at every Indian "
      + "market's exact latitude/longitude to 216,151 UN WFP food-price records, testing "
      + "time lags from 0 to 8 months to separate genuine weather-price signals from noise.",
    highlights: [
      "Tested 21 staple commodities across 63 Indian markets over 62 years of rainfall history.",
      "Only onions survive a strict Bonferroni multiple-testing correction — statistically significant in 61 of 63 markets (sign test p = 4e-16).",
      "Engineered around India's server blocks (data.gov.in / agmarknet) using globally accessible keyless ERA5 + WFP HDX data.",
      "Rebuilds its SQLite database, runs automated pytest & deploy checks, and redeploys itself nightly via GitHub Actions.",
    ],
    stack: ["Python", "SQLite", "Flask", "ERA5 Climate Data", "WFP HDX", "Bonferroni / Sign Test", "GitHub Actions", "Render"],
    metrics: [
      { label: "Rainfall Span", value: "62 Years" },
      { label: "Price Records", value: "216,151" },
      { label: "Onion Markets", value: "61 / 63" },
      { label: "Significance", value: "p = 4e-16" },
    ],
  },
  "mandi-lens": {
    subtitle: "Fast Open-Data Tool & API for Indian Wholesale Crop Prices",
    overview:
      "Government agricultural market prices on data.gov.in are free and public, yet buried "
      + "inside slow portals with inconsistent fields and broken pagination. Mandi Lens turns "
      + "that messy live dataset into a fast, phone-friendly lookup tool, REST API, and interactive "
      + "3D price explorer anyone can use to check real wholesale crop rates.",
    highlights: [
      "Processes 1,480,884 real wholesale mandi price records spanning 1,741 Indian markets and 14 major crops.",
      "Built as a practical public tool with a clean REST API and an interactive 3D Explorer view (/explore) — not a static notebook.",
      "Verified with 37 automated unit tests and 25/25 real-data validation checks.",
      "Includes bundled sample fixtures so anyone can run the entire stack locally in 60 seconds with no API key.",
    ],
    stack: ["Python", "ETL Ingestion", "REST API", "SQLite", "3D Explorer", "Automated Testing (37 tests)"],
    metrics: [
      { label: "Real Records", value: "1.48M" },
      { label: "Indian Mandis", value: "1,741" },
      { label: "Crops Tracked", value: "14" },
      { label: "Data Checks", value: "25 / 25" },
    ],
  },
  "sam-career-studio": {
    subtitle: "Personal Career Command Center, CRM & Truth-Preserving Resume Studio",
    overview:
      "An end-to-end responsive Progressive Web App (installable on Android) built to manage "
      + "a real job search cleanly. Combines automated multi-portal job scanning, a 6-stage "
      + "application CRM, a deterministic truth-preserving ATS resume engine (DOCX/PDF export), "
      + "skills tracking, and interview prep.",
    highlights: [
      "Hourly multi-portal job scanner across 10+ feeds (LinkedIn, Naukri, Indeed, Glassdoor, Lever, Greenhouse, RemoteOK) with URL deduplication.",
      "Truth-preserving resume generator: tailors DOCX and PDF resumes strictly from verified evidence without ever hallucinating a skill or date.",
      "Installable Android PWA with offline service worker, cached CRM storage, and a custom Three.js dark particle interface.",
      "Strict role-preference guardrails automatically filtering out telecalling/BPO voice roles in favor of Data, BI, MIS & Operations Analytics.",
    ],
    stack: ["Python", "Flask", "SQLite", "PWA / Service Worker", "Three.js", "DOCX & PDF Generation", "GitHub Actions"],
    metrics: [
      { label: "Job Portals", value: "10+ Feeds" },
      { label: "CRM Stages", value: "6-Stage" },
      { label: "Blueprints", value: "16 Built" },
      { label: "Platform", value: "Android PWA" },
    ],
  },
  "job-automation": {
    subtitle: "No-Cost, Review-First Automated Job Discovery Pipeline",
    overview:
      "An ethical, zero-cost data ingestion pipeline that gathers public LinkedIn job cards, "
      + "read-only Naukri email alerts, and six public Telegram analytics channels, filters for "
      + "legitimate Data/BI/MIS/Reporting roles, deduplicates canonical URLs, and writes structured "
      + "records directly to a Google Sheets Job Tracker.",
    highlights: [
      "Zero browser automation or auto-apply spam — strictly review-first ('Discovered' vs 'Review' statuses based on real evidence).",
      "Canonicalizes tracking URLs before deduplication so reposted links never pollute the tracker.",
      "Runs a preflight diagnostic write-and-cleanup check before touching live rows; fails GitHub Actions loudly on any auth/sheet error.",
      "Separates email/Telegram observation timestamps from true employer posting dates for honest provenance.",
    ],
    stack: ["Python", "Google Sheets API", "Gmail Read-Only Parser", "Telegram Bot / Previews", "GitHub Actions", "ETL Validation"],
    metrics: [
      { label: "Cost", value: "₹0 / Free" },
      { label: "Channels", value: "6+ Sources" },
      { label: "Safety", value: "Review-First" },
      { label: "Pipeline", value: "Automated" },
    ],
  },
  "Data-Analytics-Car-Prices-Project": {
    subtitle: "26-Year Automotive Pricing & Depreciation Study",
    overview:
      "Full end-to-end vehicle pricing study covering 7,994 automotive sales records across "
      + "26 years (1990–2015). Combines Excel cleaning, SQL market aggregations, R statistical "
      + "testing & regression modeling, and interactive Tableau dashboards to explain used-car depreciation.",
    highlights: [
      "Uncovered a 31% jump in average vehicle prices between 2014 and 2015.",
      "Found sedans make up 28% of the market while experiencing the steepest depreciation curves.",
      "Built a multi-variable regression model explaining 72% of vehicle selling-price variance.",
      "Delivered interactive Tableau dashboards breaking down pricing by body style, brand share, and age.",
    ],
    stack: ["Excel", "SQL", "R", "Regression Modeling", "Tableau", "EDA"],
    metrics: [
      { label: "Vehicles", value: "7,994" },
      { label: "Time Span", value: "1990–2015" },
      { label: "Price Surge", value: "+31%" },
      { label: "R² Variance", value: "72%" },
    ],
  },
  "Loan-Risk-Default-Analysis": {
    subtitle: "Consumer Credit Risk Tiering & Default Early-Warning Study",
    overview:
      "Full-stack financial risk investigation across 120,000+ consumer loan records to test "
      + "which behavioral and credit indicators genuinely precede default — and whether traditional "
      + "demographic metrics like employment status actually hold predictive power.",
    highlights: [
      "Engineered High / Medium / Low risk tiers in SQL using CASE logic across credit scores and debt-to-income ratios.",
      "Constructed behavioral 'Deterioration Patterns' flagging borrowers who shifted abruptly from on-time payments to delinquency.",
      "Validated key risk correlations statistically in R via EDA and correlation matrices before dashboarding.",
      "Built executive Tableau risk distribution dashboards to guide underwriting and early-intervention teams.",
    ],
    stack: ["SQL", "R", "Excel", "Tableau", "Risk Tiering", "Correlation Analysis"],
    metrics: [
      { label: "Loan Records", value: "120,000+" },
      { label: "Risk Tiers", value: "3 Engineered" },
      { label: "Validation", value: "R Statistics" },
      { label: "Deliverable", value: "BI Dashboard" },
    ],
  },
  "Goibibo-Flight-Data-Analysis": {
    subtitle: "Indian Aviation Pricing, Routes & Booking Analytics Pipeline",
    overview:
      "Comprehensive analytics pipeline over 80,000+ Indian flight bookings from Goibibo. "
      + "Designed a normalized SQLite relational schema, authored 20+ complex SQL queries with "
      + "window functions, ran R statistical analysis, and shipped a 12-chart executive Tableau suite.",
    highlights: [
      "Cleaned and validated 80,000+ raw flight booking rows in Excel with outlier treatment and route normalization.",
      "Wrote 20+ advanced SQL queries (joins, CTEs, window functions) comparing fares across airlines, cabin classes, and stop counts.",
      "Analyzed top 10 domestic routes and seasonal booking curves to pinpoint optimal fare windows.",
      "Delivered 12 interactive Tableau visualizations with route-level and carrier-level drill-down filters.",
    ],
    stack: ["Excel", "SQLite / SQL", "R (ggplot2)", "Tableau", "Window Functions", "Schema Design"],
    metrics: [
      { label: "Flight Rows", value: "80,000+" },
      { label: "SQL Queries", value: "20+ Complex" },
      { label: "Tableau Views", value: "12 Charts" },
      { label: "Market", value: "India Aviation" },
    ],
  },
  "Retail-Sales-Analysis": {
    subtitle: "1M+ Transaction RFM Customer Segmentation & Revenue Study",
    overview:
      "Large-scale e-commerce analysis across 1,067,371 retail transactions (£8.65M revenue, "
      + "5,860 customers across 37 countries, 2009–2011). Combined SQL RFM segmentation, R statistical "
      + "profiling, and Tableau executive dashboards to uncover Pareto revenue concentration.",
    highlights: [
      "RFM Segmentation revealed Champions (just 4.2% of customers) generate 40% of total revenue, while Loyal buyers (25%) generate 45%.",
      "Identified strong Q4 seasonality: November spikes +45% above monthly average ahead of holiday gifting.",
      "Mapped geographic revenue concentration across 37 countries (UK 38%, Netherlands 12%, Ireland 9%).",
      "Flagged 20% At-Risk accounts with concrete win-back campaign recommendations.",
    ],
    stack: ["Excel", "SQL (SQLite)", "RFM Segmentation", "R", "Tableau", "Seasonality Analysis"],
    metrics: [
      { label: "Transactions", value: "1,067,371" },
      { label: "Revenue", value: "£8.65M" },
      { label: "Countries", value: "37" },
      { label: "Top 4.2% VIP", value: "40% Rev" },
    ],
  },
  "Telecom-Churn-Analysis": {
    subtitle: "Customer Retention Diagnostics & High-Risk Churn Modeling",
    overview:
      "Analyzed 7,043 telecom subscribers (25 demographic, service, and billing columns from "
      + "Maven Analytics) to isolate the exact contract and product-bundle drivers behind a "
      + "26.5% overall customer churn rate.",
    highlights: [
      "Contract length is the #1 churn lever: Month-to-Month customers churn at 42% vs 11% (1-year) and just 3% (2-year).",
      "Subscribers lacking Online Security add-ons churn at 45%, alongside high-bill ($100+/mo) and under-12-month tenure cohorts.",
      "Delivered prioritized retention roadmap: month-to-month upgrade incentives, security bundling, and 6-month onboarding check-ins.",
      "Built cross-tool deliverables in Excel, SQL, R, Power BI, and Tableau.",
    ],
    stack: ["Excel", "SQL", "R", "Tableau", "Power BI", "Churn Analytics"],
    metrics: [
      { label: "Customers", value: "7,043" },
      { label: "Base Churn", value: "26.5%" },
      { label: "Monthly Churn", value: "42%" },
      { label: "2-Yr Churn", value: "3%" },
    ],
  },
  "weather-data-analysis": {
    subtitle: "10-Year Hourly Meteorological Pattern Analysis (First Analytics Project)",
    overview:
      "My very first end-to-end data analysis project — turning 96,453 hourly weather logs "
      + "(2006–2016) into structured insights using Excel cleaning, SQLite querying, and Tableau "
      + "time-series visualization.",
    highlights: [
      "Cleaned 96,453 hourly records in Excel, resolving 517 missing precipitation entries and flagging invalid zero-pressure sensor glitches.",
      "Engineered Time-of-Day and Temperature-Band helper dimensions for multi-granularity SQL querying.",
      "Quantified diurnal heating peaks (13:00–15:00), seasonal cycles, and visibility drops during rainy/windy intervals.",
      "Marked the launchpad from classroom exercises into building real, reproducible data projects.",
    ],
    stack: ["Excel", "SQLite", "SQL", "Tableau", "Data Cleaning", "Time-Series EDA"],
    metrics: [
      { label: "Hourly Logs", value: "96,453" },
      { label: "Time Span", value: "10 Years" },
      { label: "Avg Temp", value: "11.93°C" },
      { label: "Avg Visibility", value: "10.35 km" },
    ],
  },
};
