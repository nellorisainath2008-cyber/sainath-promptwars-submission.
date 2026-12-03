export interface BlueprintMilestone {
  phase: string;
  title: string;
  description: string;
  skillsCovered: string[];
  estimatedHours: number;
  dueDate: string;
}

export interface CareerBlueprint {
  slug: string;
  title: string;
  domain: string;
  summary: string;
  medianSalary: string;
  growthOutlook: string;
  coreSkills: string[];
  dayInLife: string;
  estimatedWeeks: number;
  milestones: BlueprintMilestone[];
}

export const CAREER_ROADMAP_BLUEPRINTS: CareerBlueprint[] = [
  {
    slug: 'ai-systems-engineer',
    title: 'AI Systems Engineer',
    domain: 'Artificial Intelligence & Data',
    summary:
      'Design and ship production LLM pipelines, vector retrieval architectures, evaluation harnesses, and low-latency inference services.',
    medianSalary: '$148,000',
    growthOutlook: '+34% through 2032',
    coreSkills: [
      'Python',
      'TypeScript',
      'PostgreSQL',
      'pgvector',
      'LLM Evaluation',
      'Distributed Systems',
      'Docker',
    ],
    dayInLife:
      'Benchmark retrieval recall across pgvector indexes, refine tool-calling agent loops, and profile token latency across production services.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Build Structured Prompting & Embedding Pipelines',
        description:
          'Implement typed JSON-schema generation, batch text chunking, and 768-dimension embedding pipelines with retry backoff.',
        skillsCovered: ['Python', 'TypeScript'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Design PostgreSQL + pgvector Hybrid Search',
        description:
          'Create vector columns, HNSW indexes, and combined full-text + cosine similarity SQL queries.',
        skillsCovered: ['PostgreSQL', 'pgvector'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Implement Deterministic Tool-Calling Agent Loop',
        description:
          'Build a multi-turn function-calling runtime with strict input validation, audit logging, and graceful error recovery.',
        skillsCovered: ['TypeScript', 'Distributed Systems'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Containerize Inference & Worker Services',
        description:
          'Package API servers and async embedding workers in Docker with health probes and connection pooling.',
        skillsCovered: ['Docker', 'PostgreSQL'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Ship Automated LLM Evaluation Harness',
        description:
          'Create a 50-case golden dataset measuring retrieval recall@k, latency p95, and schema adherence across prompt versions.',
        skillsCovered: ['LLM Evaluation', 'Python'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Production AI Case Study & Live Demo',
        description:
          'Deploy a working RAG/agent application with architecture diagrams, benchmark charts, and reproducible repository.',
        skillsCovered: ['TypeScript', 'pgvector', 'Docker'],
        estimatedHours: 12,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Complete AI Systems Design Mock Drills',
        description:
          'Practice architecting multi-tenant semantic search, rate limiting, caching, and guardrail pipelines.',
        skillsCovered: ['Distributed Systems', 'LLM Evaluation'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Tailor Resume & Submit Targeted Applications',
        description:
          'Quantify latency, recall, and cost improvements on resume bullets and apply to AI infrastructure teams.',
        skillsCovered: ['LLM Evaluation', 'TypeScript'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'machine-learning-engineer',
    title: 'Machine Learning Engineer',
    domain: 'Artificial Intelligence & Data',
    summary:
      'Train, fine-tune, and deploy predictive and deep learning models with reproducible feature stores and monitoring.',
    medianSalary: '$152,000',
    growthOutlook: '+36% through 2032',
    coreSkills: [
      'Python',
      'PyTorch',
      'Scikit-learn',
      'SQL',
      'Feature Engineering',
      'MLOps',
      'Model Evaluation',
    ],
    dayInLife:
      'Run ablation experiments in PyTorch, debug training data leakage, and monitor drift metrics on deployed inference endpoints.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Linear Algebra, Probability & PyTorch Tensors',
        description:
          'Implement gradient descent, backpropagation, and regularization from scratch before moving to PyTorch modules.',
        skillsCovered: ['Python', 'PyTorch'],
        estimatedHours: 12,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Reproducible Tabular Feature Pipelines',
        description:
          'Prevent target leakage using scikit-learn pipelines, cross-validation splits, and SQL feature extractions.',
        skillsCovered: ['Scikit-learn', 'SQL', 'Feature Engineering'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Fine-Tune Transformer or Vision Architecture',
        description:
          'Train a domain-specific classifier or ranker with mixed precision, learning-rate scheduling, and experiment tracking.',
        skillsCovered: ['PyTorch', 'Model Evaluation'],
        estimatedHours: 16,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Optimize Model Quantization & Batch Inference',
        description:
          'Export trained weights to ONNX/TorchScript and benchmark throughput vs. accuracy tradeoffs.',
        skillsCovered: ['MLOps', 'PyTorch'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Deploy End-to-End Prediction Service with Drift Alerts',
        description:
          'Serve real-time predictions behind a REST endpoint with input schema checks and prediction distribution logging.',
        skillsCovered: ['MLOps', 'Python', 'SQL'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Write Technical Error-Analysis Report',
        description:
          'Document confusion matrices, calibration curves, and failure-slice mitigations on your flagship ML project.',
        skillsCovered: ['Model Evaluation', 'Feature Engineering'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice ML Coding & Case Study Interviews',
        description:
          'Work through k-means, decision tree, loss functions, and recommendation-system design problems.',
        skillsCovered: ['PyTorch', 'Scikit-learn'],
        estimatedHours: 10,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Submit Portfolio & Outreach to Applied ML Teams',
        description:
          'Package benchmarked repositories and reach out to hiring managers with concise model-impact summaries.',
        skillsCovered: ['Model Evaluation', 'MLOps'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'data-infrastructure-engineer',
    title: 'Data Infrastructure Engineer',
    domain: 'Artificial Intelligence & Data',
    summary:
      'Architect reliable event ingestion pipelines, columnar warehouses, and real-time feature stores powering product analytics.',
    medianSalary: '$140,000',
    growthOutlook: '+28% through 2032',
    coreSkills: [
      'SQL',
      'Python',
      'PostgreSQL',
      'Apache Kafka',
      'dbt',
      'Data Modeling',
      'Airflow',
    ],
    dayInLife:
      'Tune query execution plans, build idempotent ETL workflows, and maintain data quality SLAs for product and ML teams.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Dimensional Modeling & Window Functions',
        description:
          'Design star schemas, slowly changing dimensions, and complex analytical SQL queries using CTEs and window functions.',
        skillsCovered: ['SQL', 'Data Modeling'],
        estimatedHours: 12,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Analyze Query Plans & Indexing in PostgreSQL',
        description:
          'Use EXPLAIN ANALYZE to eliminate sequential scans, tune composite indexes, and partition high-volume event tables.',
        skillsCovered: ['PostgreSQL', 'SQL'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Modular dbt Transformations & Data Tests',
        description:
          'Create staging, intermediate, and mart models in dbt with automated freshness, uniqueness, and referential tests.',
        skillsCovered: ['dbt', 'SQL', 'Data Modeling'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Orchestrate Idempotent DAGs with Airflow',
        description:
          'Schedule backfill-safe batch ingestion jobs in Python with automated retries and SLA failure alerts.',
        skillsCovered: ['Airflow', 'Python'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Stream Clickstream Events with Apache Kafka',
        description:
          'Produce and consume structured Avro/JSON events into a warehouse sink with dead-letter handling.',
        skillsCovered: ['Apache Kafka', 'Python', 'PostgreSQL'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish End-to-End Lakehouse Architecture Repo',
        description:
          'Include Docker Compose setup, lineage graph screenshots, and query latency benchmarks.',
        skillsCovered: ['dbt', 'Airflow', 'Apache Kafka'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Drill SQL & Data Pipeline Architecture Rounds',
        description:
          'Solve retention cohort SQL problems and design late-arriving event deduplication systems.',
        skillsCovered: ['SQL', 'Data Modeling'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Target Data Platform Roles & Finalize Resume',
        description:
          'Highlight pipeline throughput, SLA reliability, and warehouse cost savings across applications.',
        skillsCovered: ['dbt', 'PostgreSQL'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'data-scientist-applied-analytics',
    title: 'Data Scientist & Applied Analytics',
    domain: 'Artificial Intelligence & Data',
    summary:
      'Turn messy behavioral and operational datasets into causal insights, predictive models, and rigorous experimentation decisions.',
    medianSalary: '$134,000',
    growthOutlook: '+35% through 2032',
    coreSkills: [
      'Python',
      'SQL',
      'Statistics',
      'A/B Testing',
      'Pandas',
      'Scikit-learn',
      'Data Visualization',
    ],
    dayInLife:
      'Design power analyses for product experiments, investigate cohort retention drops in SQL, and present executive forecasts.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Strengthen Statistical Inference & Hypothesis Testing',
        description:
          'Review confidence intervals, p-values, Bayesian updating, and statistical power calculations in Python.',
        skillsCovered: ['Statistics', 'Python'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Master Analytical SQL & Cohort Queries',
        description:
          'Write funnel conversion, retention matrix, and sessionization queries across multi-table schemas.',
        skillsCovered: ['SQL', 'Pandas'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build End-to-End A/B Experimentation Simulator',
        description:
          'Implement randomization checks, CUPED variance reduction, and sequential testing guardrails.',
        skillsCovered: ['A/B Testing', 'Statistics', 'Python'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Train Churn & Propensity Models with Interpretability',
        description:
          'Compare gradient boosting vs. logistic regression and explain drivers using SHAP values.',
        skillsCovered: ['Scikit-learn', 'Pandas'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Decision Memo & Interactive Notebook Study',
        description:
          'Translate a real public dataset into clear product recommendations backed by crisp visualizations.',
        skillsCovered: ['Data Visualization', 'Statistics'],
        estimatedHours: 12,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Build Automated Forecasting Pipeline',
        description:
          'Forecast weekly demand with backtested cross-validation intervals and executive summary outputs.',
        skillsCovered: ['Python', 'Scikit-learn', 'SQL'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Product Sense & Experiment Design Cases',
        description:
          'Diagnose metric regressions, define north-star metrics, and handle network effects in marketplace tests.',
        skillsCovered: ['A/B Testing', 'Statistics'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Refine Case Portfolio & Apply to Analytics Teams',
        description:
          'Showcase measurable decision impact on resume and run mock technical screens.',
        skillsCovered: ['SQL', 'Data Visualization'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'full-stack-platform-engineer',
    title: 'Full-Stack Platform Engineer',
    domain: 'Software & Systems Engineering',
    summary:
      'Build end-to-end web products from relational data models and API gateways to accessible, responsive TypeScript interfaces.',
    medianSalary: '$132,000',
    growthOutlook: '+25% through 2032',
    coreSkills: [
      'TypeScript',
      'React',
      'Node.js',
      'PostgreSQL',
      'Drizzle ORM',
      'Tailwind CSS',
      'REST APIs',
    ],
    dayInLife:
      'Design schema migrations, pair on API contracts, eliminate N+1 queries, and ship accessible UI workflows with automated checks.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'TypeScript Type Systems & React State Patterns',
        description:
          'Build reusable generic hooks, discriminated unions, and clean component composition without prop-drilling.',
        skillsCovered: ['TypeScript', 'React'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Relational Schema Design & Migrations',
        description:
          'Model normalized tables, foreign keys, and indexes in PostgreSQL with Drizzle ORM.',
        skillsCovered: ['PostgreSQL', 'Drizzle ORM'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Authenticated REST API Layer',
        description:
          'Implement token verification middleware, input validation, pagination, and structured error handling in Node.js.',
        skillsCovered: ['Node.js', 'REST APIs', 'TypeScript'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Craft Responsive Accessible UI Systems',
        description:
          'Deliver keyboard-navigable forms, optimistic state updates, and dark/light parity using Tailwind CSS.',
        skillsCovered: ['Tailwind CSS', 'React'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Add Integration Tests & CI Pipeline',
        description:
          'Automate type checking, API endpoint tests, and browser smoke checks on every pull request.',
        skillsCovered: ['TypeScript', 'Node.js'],
        estimatedHours: 10,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Deploy Production Multi-User Web Application',
        description:
          'Ship a live SaaS app with persistent database storage, auth, and sub-200ms p95 API responses.',
        skillsCovered: ['PostgreSQL', 'React', 'REST APIs'],
        estimatedHours: 14,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Full-Stack Architecture & Debugging Rounds',
        description:
          'Walk through caching, database locking, CORS, and frontend performance bottlenecks.',
        skillsCovered: ['REST APIs', 'PostgreSQL'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Launch Portfolio & Apply to Product Engineering Roles',
        description:
          'Publish live demo links, architecture writeups, and quantified engineering outcomes.',
        skillsCovered: ['React', 'TypeScript'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'backend-distributed-systems-engineer',
    title: 'Backend & Distributed Systems Engineer',
    domain: 'Software & Systems Engineering',
    summary:
      'Engineer high-throughput microservices, fault-tolerant job queues, consensus protocols, and low-latency storage backends.',
    medianSalary: '$146,000',
    growthOutlook: '+26% through 2032',
    coreSkills: [
      'Go',
      'PostgreSQL',
      'Redis',
      'gRPC',
      'Distributed Systems',
      'Concurrency',
      'Observability',
    ],
    dayInLife:
      'Profile goroutine leaks, tune connection pools under spike loads, and review idempotency keys across payment workers.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Concurrency Primitives & Networking',
        description:
          'Build thread-safe worker pools, rate limiters, and TCP/HTTP servers in Go or Rust.',
        skillsCovered: ['Go', 'Concurrency'],
        estimatedHours: 12,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Transactions, Isolation Levels & Caching',
        description:
          'Implement ACID transactions, optimistic concurrency control, and Redis cache-aside invalidation.',
        skillsCovered: ['PostgreSQL', 'Redis'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build gRPC Services with Circuit Breakers',
        description:
          'Define protobuf contracts, deadlines, retries with jitter, and graceful shutdown.',
        skillsCovered: ['gRPC', 'Go', 'Distributed Systems'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Instrument OpenTelemetry Tracing & Metrics',
        description:
          'Track p50/p95/p99 latency histograms, distributed trace spans, and structured error logs.',
        skillsCovered: ['Observability', 'Distributed Systems'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Implement Distributed Job Queue or Raft Node',
        description:
          'Build a fault-tolerant task scheduler or replicated key-value store tested under simulated node failures.',
        skillsCovered: ['Distributed Systems', 'Go', 'Concurrency'],
        estimatedHours: 16,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Run Load Tests & Publish Throughput Benchmarks',
        description:
          'Benchmark 10k RPS traffic using k6/vegeta and document bottleneck fixes.',
        skillsCovered: ['Observability', 'PostgreSQL'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Solve Systems Design & Concurrency Interviews',
        description:
          'Design URL shorteners, distributed rate limiters, and notification fan-out pipelines.',
        skillsCovered: ['Distributed Systems', 'Redis'],
        estimatedHours: 10,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Core Infrastructure & Platform Teams',
        description:
          'Target backend roles highlighting latency, reliability, and throughput results.',
        skillsCovered: ['Go', 'PostgreSQL'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'mobile-app-engineer',
    title: 'Mobile App Engineer (iOS & Android)',
    domain: 'Software & Systems Engineering',
    summary:
      'Build fluid, offline-capable native and cross-platform mobile applications with crisp animations and resilient local sync.',
    medianSalary: '$130,000',
    growthOutlook: '+22% through 2032',
    coreSkills: [
      'Swift / Kotlin',
      'React Native',
      'Mobile UI',
      'Offline Sync',
      'REST & GraphQL',
      'Performance Profiling',
      'App Store Release',
    ],
    dayInLife:
      'Eliminate dropped animation frames, debug background push notifications, and ship A/B-tested onboarding flows.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Mobile Layout, Navigation & Gestures',
        description:
          'Implement tab/stack navigation, safe-area layouts, and accessible touch targets across screen sizes.',
        skillsCovered: ['Mobile UI', 'Swift / Kotlin'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Local Storage & Offline Queueing',
        description:
          'Persist user state in SQLite/Room/SwiftData and sync mutations cleanly when connectivity returns.',
        skillsCovered: ['Offline Sync', 'React Native'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Integrate Biometric Auth, Camera & Push Alerts',
        description:
          'Wire native device capabilities safely with proper permission prompts and lifecycle handling.',
        skillsCovered: ['Swift / Kotlin', 'Mobile UI'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Optimize Memory & 60fps Scroll Performance',
        description:
          'Profile list virtualization, image caching, and cold-start latency using Instruments or Android Profiler.',
        skillsCovered: ['Performance Profiling', 'React Native'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Ship Complete Offline-First Mobile App',
        description:
          'Build and package a polished app with real backend sync, dark mode, and automated UI tests.',
        skillsCovered: ['Offline Sync', 'REST & GraphQL'],
        estimatedHours: 16,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish TestFlight / Play Internal Release & Walkthrough',
        description:
          'Create a crisp screen-recorded walkthrough and release notes detailing architectural decisions.',
        skillsCovered: ['App Store Release', 'Mobile UI'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Drill Mobile Architecture & Lifecycle Interviews',
        description:
          'Practice memory management, reactive streams, deep linking, and offline conflict resolution.',
        skillsCovered: ['Performance Profiling', 'Swift / Kotlin'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Submit Portfolio & Apply to Mobile Product Teams',
        description:
          'Include installable demo links and crash-free/startup metrics on your resume.',
        skillsCovered: ['App Store Release', 'React Native'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'embedded-robotics-engineer',
    title: 'Embedded Systems & Robotics Engineer',
    domain: 'Software & Systems Engineering',
    summary:
      'Program real-time firmware, sensor fusion loops, and autonomous motion control software bridging hardware and compute.',
    medianSalary: '$135,000',
    growthOutlook: '+20% through 2032',
    coreSkills: [
      'C / C++',
      'RTOS',
      'ROS 2',
      'Control Systems',
      'Sensor Fusion',
      'Linux',
      'Hardware Debugging',
    ],
    dayInLife:
      'Inspect SPI/CAN bus logic analyzer traces, tune PID control loops in Gazebo, and optimize deterministic firmware memory.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Modern C/C++ Memory & Bit Manipulation',
        description:
          'Practice pointer arithmetic, volatile registers, fixed-size buffers, and zero-heap allocation patterns.',
        skillsCovered: ['C / C++', 'Hardware Debugging'],
        estimatedHours: 12,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Interrupt-Driven Microcontroller Drivers',
        description:
          'Implement UART, I2C, and SPI communication drivers with DMA and deterministic timing.',
        skillsCovered: ['RTOS', 'C / C++'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Implement Real-Time Tasks with FreeRTOS',
        description:
          'Structure multi-task firmware using queues, semaphores, and watchdog timers without priority inversion.',
        skillsCovered: ['RTOS', 'Linux'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Simulate Kinematics & Sensor Fusion in ROS 2',
        description:
          'Fuse IMU and wheel odometry via Kalman filtering and publish autonomous navigation nodes in ROS 2.',
        skillsCovered: ['ROS 2', 'Sensor Fusion', 'Control Systems'],
        estimatedHours: 16,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Build Closed-Loop PID Controller Hardware/Sim Demo',
        description:
          'Document step-response tuning, telemetry plots, and clean C++ firmware on GitHub.',
        skillsCovered: ['Control Systems', 'C / C++'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Verify Firmware with Unit Tests & HIL Simulation',
        description:
          'Mock hardware abstraction layers to run automated regression checks in CI.',
        skillsCovered: ['Hardware Debugging', 'ROS 2'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Embedded & Robotics Technical Interviews',
        description:
          'Review interrupt latency, memory alignment, state estimation, and CAN/Ethernet protocols.',
        skillsCovered: ['C / C++', 'RTOS'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Robotics, Autonomous & Hardware Teams',
        description:
          'Highlight telemetry videos, schematic literacy, and real-time performance wins.',
        skillsCovered: ['ROS 2', 'Control Systems'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'cloud-security-engineer',
    title: 'Cloud Security Engineer',
    domain: 'Cloud, DevOps & Security',
    summary:
      'Harden cloud workloads, automate identity and access controls, and embed threat modeling into developer deployment pipelines.',
    medianSalary: '$145,000',
    growthOutlook: '+32% through 2032',
    coreSkills: [
      'Cloud IAM',
      'Linux',
      'Threat Modeling',
      'OAuth 2.0 / OIDC',
      'Kubernetes',
      'Go',
      'Terraform',
    ],
    dayInLife:
      'Review service-to-service auth boundaries, triage dependency advisories, and build automated policy-as-code guardrails.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Linux Internals, Networking & TLS',
        description:
          'Inspect namespaces, firewall rules, DNS, mTLS certificates, and packet flows with tcpdump.',
        skillsCovered: ['Linux', 'Threat Modeling'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Implement OAuth 2.0, OIDC & Least-Privilege IAM',
        description:
          'Audit JWT verification, PKCE flows, service accounts, and IAM role assumption boundaries.',
        skillsCovered: ['OAuth 2.0 / OIDC', 'Cloud IAM'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Codify Secure Cloud Environments with Terraform',
        description:
          'Provision isolated VPCs, encrypted storage, and secret managers via Infrastructure as Code with policy checks.',
        skillsCovered: ['Terraform', 'Cloud IAM'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Harden Kubernetes Clusters & Runtime Policies',
        description:
          'Enforce network policies, non-root containers, RBAC rules, and image signature verification.',
        skillsCovered: ['Kubernetes', 'Linux'],
        estimatedHours: 14,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Build Automated Cloud Security Scanner in Go',
        description:
          'Write a CLI tool detecting overly permissive IAM policies, public buckets, and unpinned container digests.',
        skillsCovered: ['Go', 'Cloud IAM', 'Terraform'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish STRIDE Threat Model & Remediation Playbook',
        description:
          'Document attack trees, blast-radius reduction, and automated CI security gates for a sample multi-service app.',
        skillsCovered: ['Threat Modeling', 'OAuth 2.0 / OIDC'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Security Architecture & Incident Drills',
        description:
          'Walk through credential-leak containment, SSRF mitigation, and zero-trust service mesh design.',
        skillsCovered: ['Threat Modeling', 'Kubernetes'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Cloud Security & AppSec Engineering Roles',
        description:
          'Showcase policy-as-code repositories and measurable vulnerability-reduction projects.',
        skillsCovered: ['Cloud IAM', 'Go'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'devops-site-reliability-engineer',
    title: 'DevOps & Site Reliability Engineer (SRE)',
    domain: 'Cloud, DevOps & Security',
    summary:
      'Automate zero-downtime deployments, Kubernetes orchestration, SLO error budgets, and resilient cloud infrastructure.',
    medianSalary: '$138,000',
    growthOutlook: '+24% through 2032',
    coreSkills: [
      'Kubernetes',
      'Terraform',
      'Docker',
      'CI/CD',
      'Prometheus & Grafana',
      'Linux',
      'Python / Go',
    ],
    dayInLife:
      'Investigate alert fatigue on PagerDuty, automate Terraform module upgrades, and run blameless postmortems.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Automate Multi-Stage Containers & Linux Troubleshooting',
        description:
          'Optimize minimal container images and diagnose CPU, memory, and disk bottlenecks with Linux CLI tools.',
        skillsCovered: ['Docker', 'Linux'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Reusable Terraform Cloud Modules',
        description:
          'Manage remote state locking, environment workspaces, and automated plan previews in CI.',
        skillsCovered: ['Terraform', 'CI/CD'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Deploy Production Workloads on Kubernetes',
        description:
          'Configure autoscaling (HPA), ingress TLS, rolling canary deployments, and PodDisruptionBudgets.',
        skillsCovered: ['Kubernetes', 'Docker'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Implement SLO Dashboards & Alerting Pipelines',
        description:
          'Instrument RED/USE metrics in Prometheus & Grafana and configure burn-rate SLO alerts.',
        skillsCovered: ['Prometheus & Grafana', 'Linux'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Ship GitOps Zero-Downtime Delivery Pipeline',
        description:
          'Connect GitHub Actions, container scanning, and automated rollback verification in a live cluster.',
        skillsCovered: ['CI/CD', 'Kubernetes', 'Terraform'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Run Chaos Fault-Injection & Postmortem Report',
        description:
          'Simulate pod/AZ outages and write a crisp SRE postmortem with action items and recovery metrics.',
        skillsCovered: ['Prometheus & Grafana', 'Python / Go'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Linux, Networking & Incident Interviews',
        description:
          'Debug DNS failures, kernel OOM kills, and database failover architectures under time constraints.',
        skillsCovered: ['Linux', 'Kubernetes'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Infrastructure, Platform & SRE Roles',
        description:
          'Highlight deployment velocity, uptime SLOs, and infrastructure cost reductions.',
        skillsCovered: ['Terraform', 'CI/CD'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'penetration-tester-security-analyst',
    title: 'Penetration Tester & Offensive Security Analyst',
    domain: 'Cloud, DevOps & Security',
    summary:
      'Identify exploitable vulnerabilities across web apps, APIs, and enterprise networks through ethical adversary simulation.',
    medianSalary: '$126,000',
    growthOutlook: '+32% through 2032',
    coreSkills: [
      'Web Exploitation',
      'Network Pentesting',
      'Burp Suite',
      'Python Scripting',
      'Active Directory',
      'OWASP Top 10',
      'Security Reporting',
    ],
    dayInLife:
      'Chain authorization bypass bugs in API scopes, automate recon scripts in Python, and write clear remediation guidance.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master HTTP Internals, TCP/IP & Enumeration',
        description:
          'Analyze request smuggling, cookies, CORS, and service fingerprinting using nmap and Wireshark.',
        skillsCovered: ['Network Pentesting', 'OWASP Top 10'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Complete OWASP Top 10 Web Exploitation Labs',
        description:
          'Exploit and remediate SQLi, XSS, IDOR, SSRF, and broken authentication in controlled sandboxes.',
        skillsCovered: ['Web Exploitation', 'Burp Suite'],
        estimatedHours: 14,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Automate Recon & Exploit PoCs in Python',
        description:
          'Write clean scripts for subdomain discovery, API fuzzing, and JWT signature testing.',
        skillsCovered: ['Python Scripting', 'Web Exploitation'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Practice Linux Privilege Escalation & AD Paths',
        description:
          'Trace misconfigured sudoers, SUID binaries, Kerberoasting, and lateral movement in lab networks.',
        skillsCovered: ['Active Directory', 'Network Pentesting'],
        estimatedHours: 14,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Redacted Sample Pentest Assessment Report',
        description:
          'Deliver an executive summary, CVSS risk scoring, reproduction steps, and code-level patches for a lab target.',
        skillsCovered: ['Security Reporting', 'OWASP Top 10'],
        estimatedHours: 12,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Participate in Responsible Disclosure / CTF Challenges',
        description:
          'Document 5+ detailed CTF or bug-bounty writeups emphasizing root-cause fixes.',
        skillsCovered: ['Burp Suite', 'Python Scripting'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Prep Practical Code-Review & Vulnerability Triage Rounds',
        description:
          'Spot insecure deserialization, race conditions, and auth flaws in live source code snippets.',
        skillsCovered: ['OWASP Top 10', 'Security Reporting'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to AppSec, Red Team & Security Consulting',
        description:
          'Present clean technical writeups and defensive remediation empathy in every interview.',
        skillsCovered: ['Web Exploitation', 'Security Reporting'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'product-design-engineer',
    title: 'Product Design Engineer',
    domain: 'Design, Product & Creative Tech',
    summary:
      'Bridge interaction design and frontend architecture by crafting design systems, fluid motion primitives, and user-tested workflows.',
    medianSalary: '$128,000',
    growthOutlook: '+21% through 2032',
    coreSkills: [
      'React',
      'TypeScript',
      'Design Systems',
      'Figma',
      'Accessibility (WCAG)',
      'CSS Architecture',
      'User Research',
    ],
    dayInLife:
      'Prototype interactive flows in code, audit keyboard navigation and color contrast, and collaborate with engineers on shared primitives.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Design Token Architecture & Typography Scales',
        description:
          'Establish semantic color tokens, spacing grids, and responsive fluid typography in Figma and CSS.',
        skillsCovered: ['Figma', 'CSS Architecture'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Accessible Headless UI Primitives',
        description:
          'Implement focus-trapped modals, roving tabindex menus, and WCAG AA contrast validation.',
        skillsCovered: ['Accessibility (WCAG)', 'React', 'TypeScript'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Craft Compositor-Only Motion & Micro-Interactions',
        description:
          'Animate drawers, layout transitions, and reduced-motion states using transform and opacity budgets.',
        skillsCovered: ['CSS Architecture', 'React'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Run Task-Based Usability Testing Sessions',
        description:
          'Observe 5 target users completing interactive prototypes and convert friction findings into UI fixes.',
        skillsCovered: ['User Research', 'Figma'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Open-Source Component Library & Docs',
        description:
          'Ship an npm/GitHub component kit with interactive playground controls and keyboard-shortcut docs.',
        skillsCovered: ['Design Systems', 'TypeScript', 'Accessibility (WCAG)'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Write Interactive Design Engineering Case Study',
        description:
          'Show before/after prototypes, latency measurements, and code-level craft trade-offs.',
        skillsCovered: ['Design Systems', 'User Research'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Live UI Prototyping & Critique Rounds',
        description:
          'Build accessible interactive widgets from prompt specs in 45 minutes while narrating design decisions.',
        skillsCovered: ['React', 'Design Systems'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Design Systems & Frontend Craft Teams',
        description:
          'Share live hosted interactive demos alongside concise case studies.',
        skillsCovered: ['TypeScript', 'Figma'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'ux-ui-product-designer',
    title: 'UX / UI Product Designer',
    domain: 'Design, Product & Creative Tech',
    summary:
      'Shape intuitive digital products through user discovery, information architecture, high-craft visual systems, and validated flows.',
    medianSalary: '$118,000',
    growthOutlook: '+16% through 2032',
    coreSkills: [
      'Figma',
      'User Research',
      'Information Architecture',
      'Wireframing & Prototyping',
      'Visual Design',
      'Usability Testing',
      'Design Critique',
    ],
    dayInLife:
      'Synthesize customer interview recordings into journey maps, iterate interactive Figma prototypes, and pair with engineers on edge cases.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Conduct Generative User Interviews & Journey Maps',
        description:
          'Run structured discovery interviews and map pain points, mental models, and jobs-to-be-done.',
        skillsCovered: ['User Research', 'Information Architecture'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Master Auto-Layout, Variables & Variants in Figma',
        description:
          'Structure scalable component libraries supporting responsive breakpoints and theme modes.',
        skillsCovered: ['Figma', 'Visual Design'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Explore Multi-Flow Wireframes & Edge States',
        description:
          'Design empty, loading, error, and power-user states across end-to-end workflows.',
        skillsCovered: ['Information Architecture', 'Wireframing & Prototyping'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Validate Prototypes via Moderated Usability Tests',
        description:
          'Measure task completion rate, time-on-task, and comprehension errors across 6 test sessions.',
        skillsCovered: ['Usability Testing', 'User Research'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Produce Two Deep End-to-End Case Studies',
        description:
          'Frame problem statements, discarded explorations, final UI polish, and measurable outcomes clearly.',
        skillsCovered: ['Visual Design', 'Wireframing & Prototyping'],
        estimatedHours: 16,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Audit Visual Hierarchy & Accessibility Across Portfolio',
        description:
          'Refine typography pairing, contrast ratios, and crisp presentation decks.',
        skillsCovered: ['Visual Design', 'Figma'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Rehearse Portfolio Walkthrough & App Critique',
        description:
          'Deliver a tight 20-minute case-study presentation and practice whiteboard product design prompts.',
        skillsCovered: ['Design Critique', 'Information Architecture'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Product Design Teams & Gather Feedback',
        description:
          'Customize deck intros for each company domain and follow up with hiring designers.',
        skillsCovered: ['Design Critique', 'Figma'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'technical-product-manager',
    title: 'Technical Product Manager',
    domain: 'Design, Product & Creative Tech',
    summary:
      'Define product strategy for developer tools and AI platforms through customer discovery, quantitative funnel metrics, and rapid scoping.',
    medianSalary: '$136,000',
    growthOutlook: '+19% through 2032',
    coreSkills: [
      'Product Analytics',
      'SQL',
      'System Design',
      'User Interviews',
      'Experimentation',
      'API Design',
      'Roadmapping',
    ],
    dayInLife:
      'Analyze onboarding drop-off funnels, synthesize student and engineer interviews, and sequence quarterly milestones with engineering.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Write Crisp PRDs & Opportunity Solution Trees',
        description:
          'Frame user problems, measurable success metrics, non-goals, and engineering dependencies in 2-page specs.',
        skillsCovered: ['Roadmapping', 'User Interviews'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Query Activation & Retention Funnels in SQL',
        description:
          'Instrument product telemetry events and identify highest-leverage drop-off steps independently.',
        skillsCovered: ['SQL', 'Product Analytics'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Scope Technical APIs & System Trade-Offs',
        description:
          'Collaborate on REST/webhook contracts, latency SLAs, and data model constraints with engineers.',
        skillsCovered: ['API Design', 'System Design'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Design A/B Tests & Pricing Packaging Experiments',
        description:
          'Define primary and guardrail metrics and evaluate statistical significance on feature launches.',
        skillsCovered: ['Experimentation', 'Product Analytics'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Ship a Working Micro-Product or Technical Teardown',
        description:
          'Build a lightweight MVP or publish a deep technical teardown of an AI/developer workflow tool.',
        skillsCovered: ['API Design', 'Roadmapping'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Customer Discovery & Go-to-Market Case Study',
        description:
          'Synthesize 10 user interviews into a prioritized quarterly roadmap and launch checklist.',
        skillsCovered: ['User Interviews', 'Roadmapping'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Drill Product Sense, Execution & Technical Rounds',
        description:
          'Practice metric debugging, API architecture trade-offs, and prioritization frameworks.',
        skillsCovered: ['System Design', 'Product Analytics'],
        estimatedHours: 10,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to APM & Technical PM Programs',
        description:
          'Target technical product roles with quantifiable growth, retention, and shipped spec artifacts.',
        skillsCovered: ['Roadmapping', 'SQL'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'game-developer-graphics-programmer',
    title: 'Game Developer & Graphics Programmer',
    domain: 'Design, Product & Creative Tech',
    summary:
      'Create interactive worlds, custom shaders, physics loops, and responsive gameplay systems at locked 60–120fps frame budgets.',
    medianSalary: '$118,000',
    growthOutlook: '+18% through 2032',
    coreSkills: [
      'C++ / C#',
      'Unity / Unreal',
      'Linear Algebra',
      'GLSL / HLSL Shaders',
      'Game Physics',
      'Frame Profiling',
      'Gameplay Architecture',
    ],
    dayInLife:
      'Profile GPU draw calls in RenderDoc, tune character controller feel, and iterate state machines with game designers.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master 3D Vector Math, Quaternions & Game Loops',
        description:
          'Implement fixed-timestep physics updates, camera transforms, and raycasting cleanly.',
        skillsCovered: ['Linear Algebra', 'C++ / C#'],
        estimatedHours: 12,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Core Gameplay Mechanics Prototype',
        description:
          'Create responsive character movement, input buffering, and collision response in Unity or Unreal.',
        skillsCovered: ['Unity / Unreal', 'Gameplay Architecture'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Write Custom Lighting & Post-Processing Shaders',
        description:
          'Author vertex/fragment shaders for stylized lighting, water ripples, or GPU particle systems.',
        skillsCovered: ['GLSL / HLSL Shaders', 'Linear Algebra'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Architect Entity State Machines, AI & Audio',
        description:
          'Implement behavior trees, pathfinding navmeshes, object pooling, and responsive audio triggers.',
        skillsCovered: ['Gameplay Architecture', 'Game Physics'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Ship Vertical Slice Playable Build on itch.io',
        description:
          'Deliver a complete 10-minute playable level with menus, juice, save state, and controller support.',
        skillsCovered: ['Unity / Unreal', 'C++ / C#'],
        estimatedHours: 16,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Profile GPU/CPU Budgets & Publish Frame Breakdown',
        description:
          'Reduce draw calls and GC allocations under 16.6ms frame time and document optimization wins.',
        skillsCovered: ['Frame Profiling', 'GLSL / HLSL Shaders'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice 3D Math, Memory & Systems Interviews',
        description:
          'Solve spatial partitioning (quadtrees/BVH), dot/cross product, and cache-locality challenges.',
        skillsCovered: ['Linear Algebra', 'C++ / C#'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Publish Reel & Apply to Game & Simulation Studios',
        description:
          'Compile a crisp 60-second gameplay/shader reel linked directly to source code.',
        skillsCovered: ['Frame Profiling', 'Gameplay Architecture'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'quantitative-researcher-trader',
    title: 'Quantitative Researcher & Trader',
    domain: 'Finance, Quant & Business',
    summary:
      'Discover statistical market signals, model stochastic pricing risk, and build low-latency backtesting engines.',
    medianSalary: '$185,000',
    growthOutlook: '+22% through 2032',
    coreSkills: [
      'Probability & Stochastics',
      'Python',
      'C++',
      'Time-Series Modeling',
      'Optimization',
      'Backtesting',
      'Risk Management',
    ],
    dayInLife:
      'Test alpha hypotheses against tick-level order book data, strip out lookahead bias, and hedge factor exposures.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Drill Combinatorics, Expected Value & Markov Chains',
        description:
          'Solve probability brainteasers, conditional expectation, and discrete-time martingales systematically.',
        skillsCovered: ['Probability & Stochastics'],
        estimatedHours: 14,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Vectorized Financial Time-Series Analysis in Python',
        description:
          'Analyze stationarity, autocorrelation, volatility clustering, and factor regressions on historical data.',
        skillsCovered: ['Python', 'Time-Series Modeling'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Bias-Free Event-Driven Backtester',
        description:
          'Model realistic transaction costs, slippage, latency, and out-of-sample walk-forward validation.',
        skillsCovered: ['Backtesting', 'Python', 'Risk Management'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Implement Portfolio Optimization & Options Pricing',
        description:
          'Code Black-Scholes Greeks, Monte Carlo simulations, and convex mean-variance optimizers.',
        skillsCovered: ['Optimization', 'Probability & Stochastics'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Optimize Order-Book Matching Engine in C++',
        description:
          'Implement a low-latency limit order book tracking nanosecond throughput and cache efficiency.',
        skillsCovered: ['C++', 'Backtesting'],
        estimatedHours: 16,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Write Statistical Arbitrage Research Paper',
        description:
          'Document hypothesis, Sharpe/Sortino ratios, drawdown controls, and regime failure modes cleanly.',
        skillsCovered: ['Time-Series Modeling', 'Risk Management'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Complete Timed Quant Mental Math & Probability Drills',
        description:
          'Simulate rapid market-making games, mental arithmetic, and stochastic calculus interviews.',
        skillsCovered: ['Probability & Stochastics', 'Risk Management'],
        estimatedHours: 10,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Prop Trading & Quant Research Internships',
        description:
          'Highlight quantitative competitions, research rigor, and clean C++/Python repositories.',
        skillsCovered: ['C++', 'Python'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'investment-banking-financial-analyst',
    title: 'Investment Banking & Financial Analyst',
    domain: 'Finance, Quant & Business',
    summary:
      'Build institutional valuation models, evaluate M&A transactions, and advise capital allocation decisions.',
    medianSalary: '$125,000',
    growthOutlook: '+14% through 2032',
    coreSkills: [
      'Financial Accounting',
      '3-Statement Modeling',
      'DCF & Comps Valuation',
      'LBO Modeling',
      'Excel Shortcuts',
      'M&A Deal Analysis',
      'Presentation Decks',
    ],
    dayInLife:
      'Update sensitivity tables in Excel, analyze 10-K footnotes for normalized EBITDA, and refine pitchbook slides.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Accounting Linkages Across 3 Statements',
        description:
          'Trace how depreciation, working capital, and debt issuance flow across Income Statement, Balance Sheet, and Cash Flows.',
        skillsCovered: ['Financial Accounting', '3-Statement Modeling'],
        estimatedHours: 12,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Keyboard-Only Dynamic Excel Models',
        description:
          'Practice audit-ready formatting, error checks, and dynamic scenario toggles without touching the mouse.',
        skillsCovered: ['Excel Shortcuts', '3-Statement Modeling'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Construct Full DCF & Trading/Transaction Comps',
        description:
          'Calculate WACC, unlevered free cash flow, terminal multiples, and enterprise-to-equity bridges for a public company.',
        skillsCovered: ['DCF & Comps Valuation', 'Financial Accounting'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Model Leveraged Buyout (LBO) & Accretion/Dilution',
        description:
          'Build debt schedules, cash sweeps, IRR sensitivity matrices, and merger EPS impact tables.',
        skillsCovered: ['LBO Modeling', 'M&A Deal Analysis'],
        estimatedHours: 14,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Deliver Equity Research & M&A Investment Memo',
        description:
          'Write a 6-page institutional thesis on a live public company backed by downloadable Excel valuation tabs.',
        skillsCovered: ['DCF & Comps Valuation', 'Presentation Decks'],
        estimatedHours: 12,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Build Industry Sector Football-Field Deck',
        description:
          'Synthesize valuation ranges and strategic buyer rationale in a crisp 10-slide board presentation.',
        skillsCovered: ['Presentation Decks', 'M&A Deal Analysis'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Drill 400+ Technical Valuation & Deal Questions',
        description:
          'Explain EV vs. Equity Value, deferred taxes, PIK interest, and market deal themes fluently.',
        skillsCovered: ['DCF & Comps Valuation', 'LBO Modeling'],
        estimatedHours: 10,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Conduct Coffee Chats & Submit Banking Applications',
        description:
          'Prepare tight deal stories and outreach notes ahead of recruiting timelines.',
        skillsCovered: ['M&A Deal Analysis', 'Presentation Decks'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'management-strategy-consultant',
    title: 'Management & Strategy Consultant',
    domain: 'Finance, Quant & Business',
    summary:
      'Decompose ambiguous executive challenges into MECE hypotheses, financial models, and actionable transformation roadmaps.',
    medianSalary: '$122,000',
    growthOutlook: '+15% through 2032',
    coreSkills: [
      'Structured Case Solving',
      'Market Sizing',
      'MECE Frameworks',
      'Excel Modeling',
      'Executive Storytelling',
      'Competitive Strategy',
      'Stakeholder Alignment',
    ],
    dayInLife:
      'Analyze client unit economics in Excel, facilitate a VP workshop, and structure action-titled slide storyboards.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master MECE Issue Trees & Hypothesis-Driven Thinking',
        description:
          'Break profitability, market-entry, and pricing problems into mutually exclusive, collectively exhaustive branches.',
        skillsCovered: ['MECE Frameworks', 'Structured Case Solving'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Practice Rapid Market Sizing & Case Math',
        description:
          'Solve top-down and bottom-up estimations accurately under 5-minute time caps without calculators.',
        skillsCovered: ['Market Sizing', 'Excel Modeling'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Unit Economics & Sensitivity Workbooks',
        description:
          'Model CAC/LTV, breakeven volume, and margin expansion scenarios cleanly for executive review.',
        skillsCovered: ['Excel Modeling', 'Competitive Strategy'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Write Pyramid-Principle Action-Title Slide Decks',
        description:
          'Structure persuasive executive decks where slide titles tell the complete strategic argument.',
        skillsCovered: ['Executive Storytelling', 'Stakeholder Alignment'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Complete Real Pro-Bono or Student Strategy Project',
        description:
          'Deliver a market-expansion or cost-optimization recommendation for a local business or campus organization.',
        skillsCovered: ['Competitive Strategy', 'Executive Storytelling'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Two Industry Deep-Dive Teardowns',
        description:
          'Analyze unit economics and strategic moats in emerging sectors like AI software or clean energy.',
        skillsCovered: ['Competitive Strategy', 'Market Sizing'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Complete 20+ Live Peer & Mentor Case Interviews',
        description:
          'Calibrate chart interpretation, creative brainstorming, and synthesis recommendations under pressure.',
        skillsCovered: ['Structured Case Solving', 'Executive Storytelling'],
        estimatedHours: 14,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Polish Leadership Stories & Apply to Strategy Firms',
        description:
          'Prepare PEI/behavioral impact stories and submit tailored applications.',
        skillsCovered: ['Stakeholder Alignment', 'MECE Frameworks'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'bioinformatics-computational-biologist',
    title: 'Bioinformatics & Computational Biologist',
    domain: 'Healthcare, Biotech & Science',
    summary:
      'Analyze genomic sequences, single-cell transcriptomics, and protein structures using statistical and ML pipelines.',
    medianSalary: '$124,000',
    growthOutlook: '+24% through 2032',
    coreSkills: [
      'Python',
      'R / Bioconductor',
      'Genomic Pipelines',
      'Nextflow / Snakemake',
      'Statistics',
      'Single-Cell RNA-seq',
      'Protein Modeling',
    ],
    dayInLife:
      'Run differential gene expression workflows in R, debug Nextflow container stages, and collaborate with wet-lab scientists.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Review Molecular Biology & Sequencing File Formats',
        description:
          'Work fluently with FASTQ, BAM, VCF, and GTF formats and quality-control metrics.',
        skillsCovered: ['Genomic Pipelines', 'Python'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Master Statistical Testing in R & Bioconductor',
        description:
          'Apply multiple-hypothesis correction (FDR), PCA, and generalized linear models to count matrices.',
        skillsCovered: ['R / Bioconductor', 'Statistics'],
        estimatedHours: 12,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Reproducible Nextflow / Snakemake Workflows',
        description:
          'Containerize alignment and variant-calling steps so analyses reproduce identically across clusters.',
        skillsCovered: ['Nextflow / Snakemake', 'Genomic Pipelines'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Analyze Public Single-Cell RNA-seq Datasets',
        description:
          'Perform clustering, batch-effect integration, cell-type annotation, and pathway enrichment with Scanpy/Seurat.',
        skillsCovered: ['Single-Cell RNA-seq', 'Python', 'R / Bioconductor'],
        estimatedHours: 14,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Explore Structural Biology & Protein Embedding Models',
        description:
          'Run ESM/AlphaFold inference notebooks to evaluate mutation stability or binding affinity hypotheses.',
        skillsCovered: ['Protein Modeling', 'Python'],
        estimatedHours: 12,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Open-Science Reproducible Biomarker Repo',
        description:
          'Host a documented pipeline on GitHub with clear biological interpretation and publication-grade plots.',
        skillsCovered: ['Nextflow / Snakemake', 'Statistics'],
        estimatedHours: 10,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Bioinformatics Coding & Experimental Design',
        description:
          'Prepare to discuss confounding variables, batch correction, and algorithm complexity on biological data.',
        skillsCovered: ['Statistics', 'Single-Cell RNA-seq'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Biotech, Pharma & Computational Research Labs',
        description:
          'Connect pipeline engineering skills to therapeutic discovery outcomes in your resume.',
        skillsCovered: ['Genomic Pipelines', 'Protein Modeling'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'biomedical-clinical-data-engineer',
    title: 'Biomedical & Clinical Health Data Engineer',
    domain: 'Healthcare, Biotech & Science',
    summary:
      'Build compliant FHIR/HL7 clinical data pipelines, physiological signal analytics, and diagnostic decision-support tools.',
    medianSalary: '$120,000',
    growthOutlook: '+21% through 2032',
    coreSkills: [
      'Python',
      'SQL',
      'FHIR / HL7',
      'HIPAA Security',
      'Signal Processing',
      'Biostatistics',
      'Clinical Validation',
    ],
    dayInLife:
      'Normalize EHR FHIR bundles into longitudinal patient tables, validate ECG noise filters, and document audit trails.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Understand Healthcare Interoperability & FHIR/HL7',
        description:
          'Parse Patient, Observation, and Encounter FHIR resources and map medical coding systems (ICD-10, LOINC, SNOMED).',
        skillsCovered: ['FHIR / HL7', 'Python'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Master HIPAA Privacy, De-Identification & Access Audit',
        description:
          'Implement Safe Harbor de-identification, role-based access logging, and encrypted data transport.',
        skillsCovered: ['HIPAA Security', 'SQL'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Longitudinal Clinical ETL Pipeline',
        description:
          'Transform synthetic Synthea FHIR records into an OMOP-inspired analytical PostgreSQL schema.',
        skillsCovered: ['SQL', 'FHIR / HL7', 'Python'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Process Wearable & Physiological Time-Series',
        description:
          'Filter artifacts and extract heart-rate variability or EEG spectral features cleanly.',
        skillsCovered: ['Signal Processing', 'Biostatistics'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Validate Clinical Risk Model with Subgroup Fairness',
        description:
          'Evaluate sensitivity, specificity, AUROC, and calibration across demographic cohorts using synthetic EHR data.',
        skillsCovered: ['Clinical Validation', 'Biostatistics'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Health-Tech Architecture & Compliance Brief',
        description:
          'Document end-to-end data lineage, audit controls, and clinical workflow safety checks.',
        skillsCovered: ['HIPAA Security', 'Clinical Validation'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Prepare Health-Tech System & Ethics Case Studies',
        description:
          'Practice handling alert fatigue, false negatives, and FDA SaMD validation concepts.',
        skillsCovered: ['Clinical Validation', 'FHIR / HL7'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Digital Health, MedTech & Hospital Analytics',
        description:
          'Highlight interoperability standards, data integrity, and clinical validation rigor.',
        skillsCovered: ['SQL', 'HIPAA Security'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'growth-marketing-revenue-analyst',
    title: 'Growth Marketing & Revenue Analyst',
    domain: 'Growth, Media & Operations',
    summary:
      'Drive scalable user acquisition, lifecycle retention, attribution modeling, and conversion optimization.',
    medianSalary: '$105,000',
    growthOutlook: '+18% through 2032',
    coreSkills: [
      'Growth Experimentation',
      'SQL',
      'Lifecycle & CRM',
      'SEO & Content',
      'Paid Acquisition',
      'Attribution Analytics',
      'Copywriting',
    ],
    dayInLife:
      'Analyze payback periods across acquisition channels, launch landing-page copy tests, and automate activation sequences.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master SaaS & Consumer Funnel Economics',
        description:
          'Calculate CAC, LTV, payback period, viral k-factor, and cohort retention curves in spreadsheets and SQL.',
        skillsCovered: ['Attribution Analytics', 'SQL'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Craft High-Converting Messaging & Positioning',
        description:
          'Write value-proposition hierarchies, landing page wireframes, and customer-interview-backed copy.',
        skillsCovered: ['Copywriting', 'SEO & Content'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Technical SEO & Programmatic Content Plan',
        description:
          'Audit crawlability, search-intent clusters, and conversion attribution from organic landing pages.',
        skillsCovered: ['SEO & Content', 'Attribution Analytics'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Design Lifecycle Onboarding & Churn-Winback Flows',
        description:
          'Map behavioral event triggers to personalized email/in-app nudges with holdout control groups.',
        skillsCovered: ['Lifecycle & CRM', 'Growth Experimentation'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Execute Live Growth Campaign or Conversion Audit',
        description:
          'Grow a real newsletter, campus event, or open-source product and report verified funnel conversion metrics.',
        skillsCovered: ['Paid Acquisition', 'Growth Experimentation'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Multi-Touch Attribution Dashboard',
        description:
          'Compare first-touch, last-touch, and incrementality lift findings in a clean executive summary.',
        skillsCovered: ['Attribution Analytics', 'SQL'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Growth Case & Channel-Mix Interviews',
        description:
          'Diagnose rising CAC, design activation experiments, and allocate $100k test budgets cleanly.',
        skillsCovered: ['Growth Experimentation', 'Paid Acquisition'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Product Growth & Revenue Operations Roles',
        description:
          'Lead with verified conversion lift numbers and SQL/analytics fluency.',
        skillsCovered: ['Lifecycle & CRM', 'Copywriting'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'technical-writer-developer-advocate',
    title: 'Technical Writer & Developer Advocate',
    domain: 'Growth, Media & Operations',
    summary:
      'Accelerate developer adoption through crystal-clear API documentation, runnable sample apps, tutorials, and community feedback.',
    medianSalary: '$124,000',
    growthOutlook: '+20% through 2032',
    coreSkills: [
      'Technical Writing',
      'OpenAPI / SDK Docs',
      'TypeScript / Python',
      'Developer Experience',
      'Sample Apps',
      'Video Walkthroughs',
      'Community Strategy',
    ],
    dayInLife:
      'Test friction in quickstart guides, author reproducible GitHub starter templates, and channel developer feedback to product teams.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Apply Docs-as-Code & Information Architecture',
        description:
          'Distinguish tutorials, how-to guides, reference docs, and architecture explanations (Diataxis framework).',
        skillsCovered: ['Technical Writing', 'Developer Experience'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Document REST & SDK Contracts Using OpenAPI',
        description:
          'Write unambiguous endpoint specs, error-code tables, and copy-pasteable curl/TypeScript examples.',
        skillsCovered: ['OpenAPI / SDK Docs', 'TypeScript / Python'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build 3 Minimal Runnable Quickstart Templates',
        description:
          'Ship zero-friction starter repositories that go from clone to working API call in under 5 minutes.',
        skillsCovered: ['Sample Apps', 'TypeScript / Python'],
        estimatedHours: 14,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Run Friction Logs on Public Developer Tools',
        description:
          'Audit onboarding journeys step-by-step and propose concrete DX and error-message improvements.',
        skillsCovered: ['Developer Experience', 'Technical Writing'],
        estimatedHours: 10,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Deep-Dive Technical Article Series',
        description:
          'Write 3 well-structured engineering tutorials with architecture diagrams and working code repos.',
        skillsCovered: ['Technical Writing', 'Sample Apps'],
        estimatedHours: 14,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Record Crisp 3-Minute Developer Walkthrough Video',
        description:
          'Produce a tight, zero-fluff code demo showing problem, implementation, and verified result.',
        skillsCovered: ['Video Walkthroughs', 'Community Strategy'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Prepare Live Doc Critique & Coding Demo Rounds',
        description:
          'Practice refactoring confusing READMEs live and presenting technical concepts to mixed audiences.',
        skillsCovered: ['Developer Experience', 'Technical Writing'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to DevRel & Docs Engineering Teams',
        description:
          'Curate a clean writing + code portfolio showcasing clarity and empathy for builders.',
        skillsCovered: ['OpenAPI / SDK Docs', 'Community Strategy'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'supply-chain-operations-analyst',
    title: 'Supply Chain & Operations Analyst',
    domain: 'Growth, Media & Operations',
    summary:
      'Optimize inventory buffers, logistics routing, supplier SLAs, and demand forecasting across physical and digital operations.',
    medianSalary: '$104,000',
    growthOutlook: '+18% through 2032',
    coreSkills: [
      'SQL',
      'Operations Research',
      'Demand Forecasting',
      'Inventory Optimization',
      'Excel & Python',
      'Process Mapping',
      'KPI Dashboards',
    ],
    dayInLife:
      'Diagnose fulfillment bottlenecks in SQL, recalculate safety-stock thresholds, and align vendor lead-time commitments.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Master Inventory, Lead-Time & Queuing Fundamentals',
        description:
          'Apply EOQ, safety stock, Little’s Law, and ABC/XYZ segmentation to operational datasets.',
        skillsCovered: ['Inventory Optimization', 'Process Mapping'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Query Order, Fulfillment & SLA Data with SQL',
        description:
          'Calculate on-time-in-full (OTIF), cycle times, and bottleneck stages across warehouse logs.',
        skillsCovered: ['SQL', 'KPI Dashboards'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Build Demand Forecasting Models in Python & Excel',
        description:
          'Compare exponential smoothing, seasonality decomposition, and MAPE accuracy across SKUs.',
        skillsCovered: ['Demand Forecasting', 'Excel & Python'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Solve Linear Optimization Routing Problems',
        description:
          'Use PuLP or OR-Tools in Python to minimize warehouse-to-customer shipping cost under capacity limits.',
        skillsCovered: ['Operations Research', 'Excel & Python'],
        estimatedHours: 14,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Ship End-to-End Supply Chain Control Tower Case',
        description:
          'Combine SQL metrics, stockout alerts, and replenishment optimization in a clear portfolio case study.',
        skillsCovered: ['KPI Dashboards', 'Inventory Optimization'],
        estimatedHours: 12,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Document Lean Six Sigma Process Improvement Study',
        description:
          'Map value-stream waste and quantify projected cycle-time savings on a real operational workflow.',
        skillsCovered: ['Process Mapping', 'Operations Research'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Operational Case & SQL Technical Rounds',
        description:
          'Solve warehouse throughput bottlenecks, supplier risk trade-offs, and live SQL aggregation problems.',
        skillsCovered: ['SQL', 'Inventory Optimization'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Logistics, E-Commerce & Supply Chain Teams',
        description:
          'Emphasize quantifiable cost, lead-time, and service-level improvements.',
        skillsCovered: ['Demand Forecasting', 'KPI Dashboards'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
  {
    slug: 'legal-tech-ai-policy-specialist',
    title: 'Legal Tech & AI Governance Specialist',
    domain: 'Growth, Media & Operations',
    summary:
      'Bridge emerging AI technology, regulatory frameworks, privacy compliance, and algorithmic risk auditing.',
    medianSalary: '$128,000',
    growthOutlook: '+23% through 2032',
    coreSkills: [
      'AI Governance',
      'Privacy Law (GDPR/CCPA)',
      'Risk Auditing',
      'Technical Literacy',
      'Policy Drafting',
      'Contract & IP Analysis',
      'Stakeholder Briefings',
    ],
    dayInLife:
      'Review model-card disclosures against EU AI Act obligations, draft vendor DPAs, and lead cross-functional risk reviews.',
    estimatedWeeks: 12,
    milestones: [
      {
        phase: '01. Foundation',
        title: 'Map Global Privacy & AI Regulatory Frameworks',
        description:
          'Compare GDPR, CCPA, NIST AI RMF, and EU AI Act risk tiers and compliance duties.',
        skillsCovered: ['AI Governance', 'Privacy Law (GDPR/CCPA)'],
        estimatedHours: 10,
        dueDate: 'Week 2',
      },
      {
        phase: '01. Foundation',
        title: 'Build Technical Literacy in ML & Data Pipelines',
        description:
          'Understand training data provenance, fine-tuning, RAG, embeddings, and model evaluation metrics.',
        skillsCovered: ['Technical Literacy', 'AI Governance'],
        estimatedHours: 10,
        dueDate: 'Week 4',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Conduct Algorithmic Impact & Bias Assessments',
        description:
          'Design evaluation checklists covering fairness, transparency, human oversight, and failure fallbacks.',
        skillsCovered: ['Risk Auditing', 'Technical Literacy'],
        estimatedHours: 12,
        dueDate: 'Week 6',
      },
      {
        phase: '02. Applied Engineering',
        title: 'Draft Data Processing & AI Vendor Clauses',
        description:
          'Analyze IP ownership, indemnification, retention limits, and sub-processor controls in SaaS contracts.',
        skillsCovered: ['Contract & IP Analysis', 'Policy Drafting'],
        estimatedHours: 12,
        dueDate: 'Week 8',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Publish Complete AI Model Card & Governance Playbook',
        description:
          'Author an actionable internal governance policy and incident-response checklist for product teams.',
        skillsCovered: ['Policy Drafting', 'AI Governance'],
        estimatedHours: 12,
        dueDate: 'Week 10',
      },
      {
        phase: '03. Portfolio Proof',
        title: 'Write Executive Policy Brief on Emerging AI Risk',
        description:
          'Synthesize legal precedent and technical mitigations into a 4-page briefing memo.',
        skillsCovered: ['Stakeholder Briefings', 'Risk Auditing'],
        estimatedHours: 8,
        dueDate: 'Week 11',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Practice Cross-Functional Product & Policy Cases',
        description:
          'Navigate launch-blocking privacy trade-offs collaboratively with engineering and product leads.',
        skillsCovered: ['Stakeholder Briefings', 'Privacy Law (GDPR/CCPA)'],
        estimatedHours: 8,
        dueDate: 'Week 12',
      },
      {
        phase: '04. Recruiting Readiness',
        title: 'Apply to Trust & Safety, Privacy & AI Policy Teams',
        description:
          'Showcase practical risk playbooks and fluent technical communication.',
        skillsCovered: ['AI Governance', 'Contract & IP Analysis'],
        estimatedHours: 6,
        dueDate: 'Week 12',
      },
    ],
  },
];
