/* ============================================================
   LU BAN - data.js
   Shared synthetic demonstration data for the whole platform.
   Everything here is fictional and illustrative.
   ============================================================ */
window.LuBan = window.LuBan || {};

LuBan.data = {

  /* ---------- The demo project ---------- */
  project: {
    id: "LB-2026-017",
    name: "Portable Solar Water Purification System",
    shortName: "Solar Water Purifier",
    stage: "Engineering Design",
    progress: 42,
    budget: 3200,
    spent: 1150,
    committed: 480,
    timelineWeeks: 8,
    currentWeek: 5,
    nextMilestone: "Prototype Manufacturing",
    milestoneEta: "Week 6",
    targetRate: "20 L/h",
    power: "Solar, off-grid",
    customer: "Alex Rivera"
  },

  /* ---------- Feasibility assessment (Demo B) ---------- */
  feasibility: {
    overview: [
      { label: "Technical Feasibility", value: "High", tone: "teal" },
      { label: "Engineering Complexity", value: "Medium", tone: "gold" },
      { label: "Manufacturing Complexity", value: "Medium", tone: "gold" },
      { label: "Estimated Development Time", value: "6-8 weeks", tone: "muted" },
      { label: "Estimated Prototype Budget", value: "$2,500 - $4,000", tone: "muted" },
      { label: "Required Specialists", value: "4", tone: "muted" },
      { label: "Manufacturing Location", value: "China", tone: "muted" }
    ],
    scores: [
      { label: "Technical feasibility", pct: 88, tone: "teal" },
      { label: "Supply chain readiness", pct: 82, tone: "teal" },
      { label: "Cost confidence", pct: 74, tone: "gold" },
      { label: "Regulatory simplicity", pct: 68, tone: "gold" }
    ],
    radar: {
      labels: ["Mechanical", "Electrical", "Software", "Water Systems", "Manufacturing", "Certification"],
      values: [62, 55, 38, 71, 58, 34]
    },
    specialists: [
      { role: "Mechanical Engineer", focus: "Enclosure, structure, sealing", matched: "sarah-williams" },
      { role: "Electrical Engineer", focus: "Solar power, MPPT, battery", matched: "david-zhang" },
      { role: "Water Treatment Specialist", focus: "Filtration and UV sizing", matched: "dr-michael-chen" },
      { role: "Embedded Systems Engineer", focus: "Control board and sensors", matched: "emily-tan" }
    ],
    roadmap: [
      { step: "Product architecture", desc: "System layout, component selection, power budget", weeks: "Week 1" },
      { step: "Mechanical design", desc: "Enclosure, filtration housing, mounting, sealing", weeks: "Weeks 2-3" },
      { step: "Electrical design", desc: "Solar charging, battery, pump and UV drivers", weeks: "Weeks 3-4" },
      { step: "Prototype integration", desc: "Assembly of the first working unit", weeks: "Weeks 5-6" },
      { step: "Testing and validation", desc: "Flow rate, purification performance, endurance", weeks: "Week 7" },
      { step: "Manufacturing preparation", desc: "DFM review, RFQs, factory selection", weeks: "Week 8" }
    ]
  },

  /* ---------- Expert network (Demo D) ---------- */
  experts: [
    {
      id: "dr-michael-chen",
      name: "Dr. Michael Chen",
      specialty: "Water Treatment Engineering",
      years: 12,
      rating: 4.9,
      reviews: 47,
      rate: 85,
      location: "Shanghai, China",
      availability: "Available",
      projects: 34,
      skills: ["Membrane filtration", "UV disinfection", "System sizing", "Water quality testing"],
      bio: "Environmental engineer focused on point-of-use purification systems for off-grid communities. Led purification projects across three continents."
    },
    {
      id: "sarah-williams",
      name: "Sarah Williams",
      specialty: "Mechanical Engineering",
      years: 8,
      rating: 4.8,
      reviews: 32,
      rate: 65,
      location: "Portland, USA",
      availability: "Available",
      projects: 27,
      skills: ["Enclosure design", "DFM", "Injection molding", "Tolerance analysis"],
      bio: "Mechanical engineer specializing in ruggedized consumer enclosures and design for manufacture for small-batch production."
    },
    {
      id: "david-zhang",
      name: "David Zhang",
      specialty: "Electrical Engineering",
      years: 10,
      rating: 4.9,
      reviews: 51,
      rate: 75,
      location: "Shenzhen, China",
      availability: "Busy",
      projects: 41,
      skills: ["Power electronics", "MPPT solar charging", "PCB design", "Battery systems"],
      bio: "Power electronics engineer with a decade of solar and battery product experience in the Shenzhen hardware ecosystem."
    },
    {
      id: "emily-tan",
      name: "Dr. Emily Tan",
      specialty: "Embedded Systems",
      years: 7,
      rating: 4.7,
      reviews: 26,
      rate: 70,
      location: "Singapore",
      availability: "Available",
      projects: 22,
      skills: ["Firmware", "IoT sensors", "Low-power design", "Control systems"],
      bio: "Embedded systems researcher building low-power sensing and control for field-deployed environmental devices."
    },
    {
      id: "james-okafor",
      name: "James Okafor",
      specialty: "Industrial Design",
      years: 9,
      rating: 4.8,
      reviews: 29,
      rate: 60,
      location: "Lagos, Nigeria",
      availability: "Available",
      projects: 19,
      skills: ["Product styling", "CMF strategy", "Rapid prototyping", "Ergonomics"],
      bio: "Industrial designer translating technical products into objects people trust and enjoy using, with a focus on emerging markets."
    },
    {
      id: "li-wei",
      name: "Li Wei",
      specialty: "Manufacturing Engineering",
      years: 15,
      rating: 4.9,
      reviews: 63,
      rate: 80,
      location: "Suzhou, China",
      availability: "Busy",
      projects: 52,
      skills: ["Process planning", "Quality control", "Assembly design", "Cost reduction"],
      bio: "Manufacturing engineer who has taken more than fifty products from prototype to stable production in Jiangsu factories."
    },
    {
      id: "ana-silva",
      name: "Dr. Ana Silva",
      specialty: "Materials Science",
      years: 11,
      rating: 4.8,
      reviews: 35,
      rate: 78,
      location: "Lisbon, Portugal",
      availability: "Available",
      projects: 29,
      skills: ["Polymers", "Composites", "Material selection", "Durability testing"],
      bio: "Materials scientist advising on polymer selection, UV resistance and long-term durability for outdoor products."
    },
    {
      id: "tom-mueller",
      name: "Tom Mueller",
      specialty: "Systems Engineering",
      years: 13,
      rating: 4.7,
      reviews: 38,
      rate: 82,
      location: "Munich, Germany",
      availability: "Available",
      projects: 36,
      skills: ["Requirements engineering", "System integration", "Validation", "Risk analysis"],
      bio: "Systems engineer keeping complex electromechanical projects coherent from requirements through validation."
    }
  ],

  /* ---------- Manufacturer network (Demo E) ---------- */
  factories: [
    {
      id: "sz-precision",
      name: "Shenzhen Precision Electronics Co.",
      city: "Shenzhen",
      region: "Guangdong",
      capabilities: ["PCB Assembly", "Electronics Manufacturing"],
      moq: 10,
      leadTime: 12,
      certs: ["ISO 9001"],
      quality: 96,
      established: 2008,
      employees: 240,
      map: { x: 54, y: 78 },
      about: "Electronics manufacturer serving international IoT brands, with in-house SMT lines and functional testing."
    },
    {
      id: "dg-advanced",
      name: "Dongguan Advanced Plastics Ltd.",
      city: "Dongguan",
      region: "Guangdong",
      capabilities: ["Injection Molding", "CNC Machining"],
      moq: 50,
      leadTime: 15,
      certs: ["ISO 9001"],
      quality: 94,
      established: 2011,
      employees: 180,
      map: { x: 58, y: 73 },
      about: "Plastics specialist operating 26 injection molding machines, experienced in rugged outdoor enclosures."
    },
    {
      id: "suzhou-smart",
      name: "Suzhou Smart Manufacturing Co.",
      city: "Suzhou",
      region: "Jiangsu",
      capabilities: ["Mechanical Assembly", "Sheet Metal", "CNC Machining"],
      moq: 5,
      leadTime: 10,
      certs: ["ISO 9001"],
      quality: 98,
      established: 2014,
      employees: 320,
      map: { x: 74, y: 38 },
      about: "Precision electromechanical assembly partner with dedicated prototype lines and English-speaking project managers."
    },
    {
      id: "ningbo-flowtech",
      name: "Ningbo FlowTech Systems",
      city: "Ningbo",
      region: "Zhejiang",
      capabilities: ["Fluid Systems", "Mechanical Assembly", "CNC Machining"],
      moq: 20,
      leadTime: 14,
      certs: ["ISO 9001", "ISO 14001"],
      quality: 93,
      established: 2010,
      employees: 150,
      map: { x: 76, y: 47 },
      about: "Fluid handling and pump system integrator producing filtration and irrigation equipment for export markets."
    },
    {
      id: "gz-rapid",
      name: "Guangzhou Rapid Prototyping Works",
      city: "Guangzhou",
      region: "Guangdong",
      capabilities: ["3D Printing", "CNC Machining", "Sheet Metal"],
      moq: 1,
      leadTime: 7,
      certs: ["ISO 9001"],
      quality: 91,
      established: 2016,
      employees: 90,
      map: { x: 49, y: 71 },
      about: "Fast-turn prototyping shop for first articles and design validation, from single units to small pilot runs."
    },
    {
      id: "xm-solartech",
      name: "Xiamen SolarTech Manufacturing",
      city: "Xiamen",
      region: "Fujian",
      capabilities: ["Electronics Manufacturing", "Solar Integration", "Mechanical Assembly"],
      moq: 25,
      leadTime: 16,
      certs: ["ISO 9001"],
      quality: 95,
      established: 2012,
      employees: 210,
      map: { x: 66, y: 60 },
      about: "Solar product specialist assembling off-grid power systems, lighting and portable energy devices."
    }
  ],

  /* ---------- BOM (Demo F) ---------- */
  bom: [
    { id: "b1", component: "Solar Panel 100W", category: "Power", qty: 1, unit: "pc", cost: 65, availability: "In stock", lead: 3, alt: { name: "Flexible 100W panel", cost: 78, note: "Lighter, curved mounting" } },
    { id: "b2", component: "DC Water Pump", category: "Fluid", qty: 1, unit: "pc", cost: 32, availability: "In stock", lead: 4, alt: { name: "Brushless DC pump", cost: 45, note: "Longer service life" } },
    { id: "b3", component: "UV-C Module", category: "Treatment", qty: 1, unit: "pc", cost: 28, availability: "Limited", lead: 9, alt: { name: "UV-C LED array", cost: 36, note: "Instant start, mercury-free" } },
    { id: "b4", component: "Sediment Filter", category: "Filtration", qty: 2, unit: "pc", cost: 8, availability: "In stock", lead: 2, alt: null },
    { id: "b5", component: "Carbon Filter", category: "Filtration", qty: 1, unit: "pc", cost: 12, availability: "In stock", lead: 2, alt: { name: "Carbon block 5 micron", cost: 14, note: "Finer filtration" } },
    { id: "b6", component: "ABS Enclosure", category: "Structure", qty: 1, unit: "pc", cost: 35, availability: "In stock", lead: 6, alt: { name: "Polycarbonate enclosure", cost: 42, note: "Higher impact resistance" } },
    { id: "b7", component: "MPPT Controller", category: "Power", qty: 1, unit: "pc", cost: 24, availability: "In stock", lead: 5, alt: null },
    { id: "b8", component: "Battery 12V", category: "Power", qty: 1, unit: "pc", cost: 48, availability: "Limited", lead: 8, alt: { name: "LiFePO4 12V pack", cost: 64, note: "3x cycle life, lighter" } },
    { id: "b9", component: "Tubing and Connectors", category: "Fluid", qty: 1, unit: "set", cost: 15, availability: "In stock", lead: 3, alt: null }
  ],

  /* ---------- Manufacturing quotations (Demo G) ---------- */
  quotes: [
    {
      id: "q-a",
      factoryId: "sz-precision",
      label: "Factory A",
      prototypeCost: 850,
      leadTime: 12,
      moq: 5,
      quality: 96,
      shipping: 85,
      notes: "Strong electronics line; enclosure outsourced to a partner shop."
    },
    {
      id: "q-b",
      factoryId: "dg-advanced",
      label: "Factory B",
      prototypeCost: 720,
      leadTime: 18,
      moq: 10,
      quality: 92,
      shipping: 70,
      notes: "Lowest cost; plastics specialist with longer queue time."
    },
    {
      id: "q-c",
      factoryId: "suzhou-smart",
      label: "Factory C",
      prototypeCost: 960,
      leadTime: 10,
      moq: 3,
      quality: 98,
      shipping: 95,
      notes: "Highest quality score and fastest turnaround; full assembly in-house."
    }
  ],
  quoteWeights: { quality: 0.4, leadTime: 0.3, cost: 0.3 },

  /* ---------- Project dashboard (Demo H) ---------- */
  dashboard: {
    stages: ["Idea", "Feasibility", "Engineering Design", "Prototype", "Testing", "Production"],
    stageIndex: 2,
    weeklySpend: [180, 260, 240, 310, 160],
    weekLabels: ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"],
    activity: [
      { icon: "check-circle-2", text: "Filtration housing CAD v0.9 approved by Dr. Michael Chen", time: "2 hours ago" },
      { icon: "git-branch", text: "Electrical schematic updated with MPPT charging circuit", time: "Yesterday" },
      { icon: "package", text: "9 components added to the project BOM", time: "Yesterday" },
      { icon: "message-square", text: "AI feasibility assessment generated from consultation", time: "2 days ago" },
      { icon: "user-plus", text: "Sarah Williams joined as Mechanical Engineer", time: "3 days ago" },
      { icon: "file-text", text: "Product requirements document v1.0 published", time: "4 days ago" }
    ],
    approvals: [
      { id: "ap1", title: "Approve electrical schematic v0.9", from: "David Zhang", due: "Due in 2 days" },
      { id: "ap2", title: "Confirm enclosure material: ABS vs PC", from: "Sarah Williams", due: "Due this week" }
    ]
  }
};

/* ---------- Shared mutable demo state ---------- */
LuBan.state = {
  team: ["dr-michael-chen", "sarah-williams"],
  manufacturer: null,
  chatAnswers: {},
  bomEdited: false
};
