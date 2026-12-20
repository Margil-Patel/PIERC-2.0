export const ecosystemMetrics = [
  {
    category: "Ventures",
    value: "300+",
    suffix: "",
    title: "Startups Incubated & Supported",
    description: "From idea stage to growth stage across engineering, healthcare, cybersecurity, clean-tech & more."
  },
  {
    category: "Disbursed",
    value: "₹16+",
    suffix: "Cr",
    title: "Funding & Seed Grants Enabled",
    description: "SSIP 2.0, Startup India Seed Fund (SISFS), Startup Gujarat, BIRAC, and angel syndicates."
  },
  {
    category: "Reach",
    value: "55k+",
    suffix: "",
    title: "Students Sensitized",
    description: "Participated in entrepreneurship sensitization, bootcamps, hackathons, and validation sprints."
  },
  {
    category: "Economy",
    value: "1.6k+",
    suffix: "",
    title: "High-Value Jobs Created",
    description: "Direct employment generated across incubated deep-tech, med-tech, and product ventures."
  },
  {
    category: "Commercial",
    value: "₹60+",
    suffix: "Cr",
    title: "Cumulative Startup Revenue",
    description: "Audited commercial revenues achieved by resident and graduated portfolio ventures."
  },
  {
    category: "Engagement",
    value: "200+",
    suffix: "",
    title: "Annual Events & Programs",
    description: "Demo days, investor roundtables, Startup Bootcamps, E-Talks, and flagship festivals."
  }
];

export const fourPillars = [
  {
    number: "01",
    name: "IDEATION",
    icon: "lightbulb",
    tagline: "14-Day Validation Sprints",
    description: "5-step Design Thinking framework (Empathise, Define, Ideate, Prototype, Test) with 20–30 real customer discovery interviews.",
    details: [
      "Value Proposition & Business Model Canvas",
      "14-Day Intensive Incubation Cohorts",
      "20–30 Face-to-Face Customer Interviews",
      "Startup Bootcamp & Scorecard Validation"
    ]
  },
  {
    number: "02",
    name: "INNOVATION",
    icon: "biotech",
    tagline: "Tech Transfer & Free IPR",
    description: "Pre-seed PoC grants up to ₹2.5L (SSIP 2.0), full patent prosecution support, and access to FabLab & specialized research labs.",
    details: [
      "Up to ₹75,000 Domestic Patent Support",
      "Up to ₹1.5L International Patent Filing",
      "Pre-Seed PoC Grants (Up to ₹2.5L)",
      "MIT-Aligned FabLab & Hospital Labs"
    ]
  },
  {
    number: "03",
    name: "INCUBATION",
    icon: "domain",
    tagline: "4 Startup Studios & Schemes",
    description: "Co-working studios in Vadodara, Surat, Ahmedabad & Rajkot with legal structuring and government grant facilitation.",
    details: [
      "SISFS Funding Up to ₹70L (₹20L Grant + ₹50L Debt)",
      "Startup Gujarat Grant Up to ₹30L (+₹10L Social Impact)",
      "4 Multi-City Startup Studios",
      "Dedicated Incubation Managers"
    ]
  },
  {
    number: "04",
    name: "GROWTH",
    icon: "trending_up",
    tagline: "Investor & Market Access",
    description: "Direct syndication to angel networks, Startup Nivesh 3.0, Vibrant Gujarat & global expos, and Growthpad acceleration.",
    details: [
      "70+ Tier-1 VCs, Angels & Family Offices",
      "Startup Nivesh 3.0 (Up to ₹5 Cr)",
      "6-Month Growthpad Accelerator",
      "Corporate & Hospital Sandbox Pilots"
    ]
  }
];

export const journeyStages = [
  {
    stage: "01",
    name: "IDEA",
    timeframe: "Weeks 1-4",
    offering: "Startup Counselling",
    summary: "Problem-solution mapping, customer discovery sprints, and early feasibility analysis.",
    deliverables: ["Lean Canvas", "Problem Statement Validation", "Target Persona Analysis"]
  },
  {
    stage: "02",
    name: "VALIDATE",
    timeframe: "Weeks 5-8",
    offering: "Pre-seed Research Grants",
    summary: "Market sizing, regulatory roadmap, competitive moats, and IP patent search.",
    deliverables: ["Prior Art Report", "TAM / SAM / SOM Sizing", "Regulatory Checklist"]
  },
  {
    stage: "03",
    name: "BUILD",
    timeframe: "Months 3-5",
    offering: "FabLab & Electronics Bay",
    summary: "Physical prototyping, MVP release, software architecture, and user feedback cycles.",
    deliverables: ["Working Functional MVP", "Hardware Prototyping", "Beta User Testbed"]
  },
  {
    stage: "04",
    name: "INCUBATE",
    timeframe: "Months 6-12",
    offering: "Incubation Workspace",
    summary: "Corporate formation, dedicated venture desks, team hiring, and beta customer contracts.",
    deliverables: ["Company Incorporation", "First 10 Paying Customers", "Governance Setup"]
  },
  {
    stage: "05",
    name: "FUND",
    timeframe: "Months 12-18",
    offering: "Startup Nivesh Pitch",
    summary: "Valuation mechanics, cap table modeling, institutional pitch days, and syndication.",
    deliverables: ["Institutional Pitch Deck", "Financial Model & Cap Table", "Term Sheet Review"]
  },
  {
    stage: "06",
    name: "SCALE",
    timeframe: "Ongoing",
    offering: "Growthpad Accelerator",
    summary: "Pan-India distribution, international partnerships, Series A prep, and venture debt.",
    deliverables: ["National Distribution", "Series A Syndicate", "Enterprise Channel Expansion"]
  }
];

export const flagshipPrograms = [
  {
    id: "nivesh",
    featured: true,
    badge: "Featured Cohort",
    status: "Applications Open",
    statusColor: "error",
    title: "STARTUP NIVESH 3.0",
    subtitle: "Investor Readiness & Capital Syndication Accelerator",
    description: "The premier institutional program connecting seed-to-scale startups with over 70+ Angel Investors, Venture Funds, and HNIs across India.",
    metrics: [
      { label: "Fund Access", value: "Up to ₹5 Cr", subtext: "Funding opportunity" },
      { label: "Investor Network", value: "70+ Investors", subtext: "VCs, Angels & HNIs" },
      { label: "Curriculum", value: "8 Weeks", subtext: "Readiness journey" }
    ],
    timeline: "Final Pitching: 16-17 Dec 2026",
    cta: "Apply for Startup Nivesh 3.0"
  },
  {
    id: "healthtech",
    featured: false,
    badge: "Specialized Track",
    status: "Applications Under Review",
    statusColor: "secondary",
    title: "HealthTech Accelerator",
    subtitle: "Clinical Sandbox & Bio-Incubation",
    icon: "medical_services",
    description: "Deep clinical validation powered by the 1,100+ bed Parul Sevashram Hospital. Direct access to hospital sandbox trials, medical device certification, and BIRAC bio-grants.",
    features: [
      "1,100+ Bed Hospital pilot deployments",
      "6-Month intensive clinical validation",
      "Curated 10-startup cohort (Hybrid mode)",
      "CDSCO / FDA regulatory & ethics committee guidance"
    ],
    cta: "Explore HealthTech Cohort"
  },
  {
    id: "growthpad",
    featured: false,
    badge: "Post-Revenue Scale",
    status: "6-Month Accelerator",
    title: "Startup Growthpad Program",
    subtitle: "For Product-Ready & Early-Revenue Startups",
    description: "An intensive 6-month accelerator crafted for product-ready and early-revenue startups, offering investor pitching, pitch deck crafting, funding expertise, 1-on-1 mentorship, and market access.",
    features: [
      "Angel & VC investor pitching sessions",
      "Unit economics, CAC-LTV & break-even modeling",
      "DPIIT & Private Limited readiness support"
    ],
    cta: "Apply for Growthpad"
  },
  {
    id: "mba-eis",
    featured: false,
    badge: "Academic Tracks",
    status: "NEP-Aligned Degrees",
    title: "MBA & BBA in Entrepreneurship",
    subtitle: "BBA, Integrated BBA-MBA & MBA Acceleration",
    description: "Specialized degree programs—including BBA in Entrepreneurship, MBA in Entrepreneurship & Innovation, and MBA in Entrepreneurship, Innovation, and Startup Acceleration—integrating venture building with academics.",
    features: [
      "Incubate your startup during your degree",
      "Direct mentorship from visiting VC partners",
      "Live seed fund & pitch deck simulations"
    ],
    cta: "Curriculum Details"
  },
  {
    id: "bootcamp",
    featured: false,
    badge: "14-Day Cohort",
    status: "Applications Open",
    title: "Incubation & Startup Bootcamp",
    subtitle: "Idea Validation, Scorecard & Pitch Day",
    description: "Intensive 14-day cohorts and hands-on bootcamps covering the 5-step Design Thinking framework, scorecard validation, 20–30 field interviews, and a live pitch day.",
    features: [
      "SSIP 2.0 PoC grants up to ₹2.5 Lakhs",
      "Free IPR filing (₹75K domestic / ₹1.5L intl.)",
      "Live pitch presentation to expert jury"
    ],
    cta: "Register for Bootcamp"
  }
];

export const fabLabBays = [
  {
    id: "bay-a",
    name: "Prototyping Bay A",
    title: "Advanced 3D Fabrication Suite",
    description: "Continuous carbon fiber composite manufacturing with 20-micron surface resolution.",
    category: "Additive Manufacturing",
    icon: "print",
    image: "/images/fablab/3d-fabrication-suite.jpg",
    specs: [
      "Industrial SLA, SLS & High-Temp FDM Printers",
      "Aerospace PEEK & Ultem Resin Capabilities",
      "Large-Format Build Volume (up to 600x600x600mm)",
      "Surface Finishing & Post-Curing Chambers"
    ]
  },
  {
    id: "bay-b",
    name: "Prototyping Bay B",
    title: "Micro-Electronics Workstation",
    description: "Rapid embedded firmware debugging, IoT sensor calibration, and antenna tuning.",
    category: "Electronics & PCB",
    icon: "memory",
    image: "/images/fablab/micro-electronics-workstation.jpg",
    specs: [
      "4-Channel 1GHz Digital Storage Oscilloscopes",
      "Multi-Zone SMD Reflow Ovens & BGA Rework Station",
      "Spectrum Analyzers & RF Signal Generators",
      "Precision Micro-Soldering with ESD Safe Workbenches"
    ]
  },
  {
    id: "bay-c",
    name: "Prototyping Bay C",
    title: "5-Axis CNC & Laser Bay",
    description: "Rapid metal chassis production, sheet metal bending, and composite finishing.",
    category: "Subtractive & Laser",
    icon: "carpenter",
    image: "https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/fablab%2FLaser%20Cutter.png?alt=media&token=c719b9b4-bcbc-4b53-89b7-4a7b00286425",
    specs: [
      "High-Precision 5-Axis CNC Milling Center",
      "150W CO2 Laser Cutters & Fiber Laser Engravers",
      "Hydraulic Sheet Metal Press Brake",
      "Sub-Millimeter Aerospace Tolerances"
    ]
  },
  {
    id: "bay-d",
    name: "Prototyping Bay D",
    title: "BioNEST Analytical Lab",
    description: "Spectrophotometry, autoclave sterility suites, and live cell culture incubators.",
    category: "Biomedical & Life Sciences",
    icon: "biotech",
    image: "https://firebasestorage.googleapis.com/v0/b/edc-pierc.appspot.com/o/fablab%2F3D%20SCANNER.png?alt=media&token=646c8285-2721-4c0b-bef0-d13253a2cfa3",
    specs: [
      "Class II Biosafety Cabinets & CO2 Incubators",
      "UV-Vis Spectrophotometers & Thermal Cyclers",
      "Automated Cell Counters & High-Speed Centrifuges",
      "Clinical Sample Prep & Cold Chain Storage (-80°C)"
    ]
  }
];

export const flagshipPlatforms = [
  {
    id: "fest",
    category: "Annual Flagship",
    icon: "festival",
    title: "Vadodara Start-up Festival",
    tagline: "Western India’s Premier Founder Convention",
    description: "Western India’s premier founder convention. 10,000+ delegates, 200+ startup demo booths, and national keynote stages with prominent ecosystem unicorn founders.",
    highlights: ["10,000+ Attendees", "200+ Demo Booths", "2-Day Global Summit"],
    badgeText: "Annual Edition →"
  },
  {
    id: "hackathon",
    category: "Build Challenge",
    icon: "code",
    title: "Vadodara Hackathon",
    tagline: "48-Hour Continuous Code & Hardware Sprint",
    description: "A 48-hour continuous software and hardware sprint tackling real-world problem statements provided by government bodies and Fortune 500 corporate sponsors.",
    highlights: ["₹15L+ Cash Prizes", "1,500+ Hackers", "Corporate Grand Challenges"],
    badgeText: "Register Team →"
  },
  {
    id: "women-meet",
    category: "Diversity & Scale",
    icon: "woman",
    title: "Women's Startup Meet",
    tagline: "Empowering Next-Gen Women Founders",
    description: "Dedicated summit connecting aspiring female founders with leading women venture capitalists, angel syndicates, and grant opportunities across healthcare and commerce.",
    highlights: ["500+ Female Founders", "Dedicated Angel Syndicate", "Grant Awards"],
    badgeText: "View Network →"
  },
  {
    id: "toycathon",
    category: "Hardware Innovation",
    icon: "smart_toy",
    title: "Vadodara Toycathon",
    tagline: "National Indigenous Toy & EdTech Challenge",
    description: "National indigenous toy design and educational technology challenge fostering design thinking and child developmental psychology innovations.",
    highlights: ["National Participation", "Prototyping Grants", "IP Protection Support"],
    badgeText: "View Winners →"
  },
  {
    id: "health-fest",
    category: "Bio & MedTech",
    icon: "ecg_heart",
    title: "Healthcare Innovation Festival",
    tagline: "Translational Clinical & MedTech Expo",
    description: "Clinical expo uniting biomedical engineers, clinicians, pharmaceutical heads, and hospital administrators to vet high-impact patient care tech.",
    highlights: ["Clinical Sandbox", "Hospital Pilot Signups", "Live Doctor Reviews"],
    badgeText: "Explore Showcase →"
  },
  {
    id: "kidovation",
    category: "Next Gen",
    icon: "school",
    title: "Kidovation & Youth Summit",
    tagline: "Early-Stage STEM & Inventive Pedagogy",
    description: "Early-stage inventive pedagogy inspiring school and collegiate junior innovators through hands-on STEM challenges and introductory entrepreneurship.",
    highlights: ["K-12 & Collegiate", "STEM Maker Sprints", "Young Innovator Awards"],
    badgeText: "Learn More →"
  }
];

export const regionalStudios = [
  {
    id: "vadodara",
    name: "Vadodara Studio",
    tag: "Flagship Central HQ",
    icon: "corporate_fare",
    location: "BBA Building, Parul University Campus, Limda, Vadodara",
    description: "Comprehensive seed lab, 150+ co-working desks, FabLab prototyping bays, and clinical nexus with Parul Sevashram Hospital.",
    lead: "Soor Solanki",
    role: "Facility & Operations Manager",
    contact: "pierc@paruluniversity.ac.in",
    stats: "150+ Desks • 35+ Labs"
  },
  {
    id: "ahmedabad",
    name: "Ahmedabad Studio",
    tag: "Urban FinTech & SaaS Hub",
    icon: "location_city",
    location: "Strategic Business District, SG Highway, Ahmedabad",
    description: "Positioned in Gujarat’s financial core, connecting collegiate tech startups with venture funds, angel networks, and commercial enterprise clients.",
    lead: "Juned Shaikh",
    role: "Centre Head — Ahmedabad Hub",
    contact: "ahmedabad.pierc@paruluniversity.ac.in",
    stats: "FinTech & Enterprise Focus"
  },
  {
    id: "surat",
    name: "Surat Studio",
    tag: "Hardware & Supply Chain",
    icon: "precision_manufacturing",
    location: "Textile & Diamond Technology Corridor, Surat",
    description: "Strategically embedded within South Gujarat's manufacturing corridor, focusing on industrial automation, smart materials, and logistics IoT.",
    lead: "Pancham Baraiya",
    role: "Centre Head — Surat Hub",
    contact: "surat.pierc@paruluniversity.ac.in",
    stats: "Industrial IoT & Automation"
  },
  {
    id: "rajkot",
    name: "Rajkot Studio",
    tag: "Engineering & Heavy Tech",
    icon: "engineering",
    location: "Saurashtra Industrial Zone, Rajkot",
    description: "Saurashtra’s powerhouse for mechanical engineering ventures, automotive component innovation, casting tech, and agricultural machinery.",
    lead: "Regional Coordination Team",
    role: "Saurashtra Operations Lead",
    contact: "rajkot.pierc@paruluniversity.ac.in",
    stats: "AgriTech & Heavy Engineering"
  }
];

import piercData from './piercLiveEcosystem.json';

export const boardOfGovernors = (piercData.governors || []).map((gov) => ({
  id: gov.id,
  initials: gov.initials || gov.name.split(' ').map(n => n[0]).join('').slice(0, 2),
  name: gov.name,
  role: gov.role,
  bio: gov.bio || 'Governing leader advancing incubation governance and translational research at Parul University.',
  image: gov.image,
}));

export const operatingLeadership = (piercData.team || []).map((member) => ({
  id: member.id,
  name: member.name,
  role: member.role,
  domain: member.role,
  image: member.image,
  linkedIn: member.linkedIn,
  facebook: member.facebook,
  initials: member.initials || member.name.split(' ').map(n => n[0]).join('').slice(0, 2),
}));

export const fabLabInventory = piercData.inventory || [];
export const creativeSpaces = piercData.creativeSpaces || [];
export const ecosystemAchievers = piercData.achievers || [];
export const ecosystemAchievements = piercData.achievements || [];
export const ecosystemNewsletters = piercData.newsletters || [];
export const vsfData = piercData.vsf || {};

export const incubatedStartups = [
  {
    id: "cligent",
    sector: "Aerospace",
    name: "Cligent Technologies Private Limited",
    founder: "Ex-Airbus & HAL Veterans Team",
    highlight: "Raised ₹4 Crore",
    description: "Developing India's first 9-seater hybrid-electric STOL aircraft for regional connectivity."
  },
  {
    id: "kuhl-therm",
    sector: "CleanTech / Energy",
    name: "Kühl Therm Private Limited",
    founder: "Kishan Baravaliya & Team",
    highlight: "Raised ₹9.5 Crore",
    description: "Advanced liquid cooling solutions for data centers and EV charging infrastructure."
  },
  {
    id: "techlanz",
    sector: "DeepTech / Batteries",
    name: "Techlanz Private Limited",
    founder: "Vishal Ahuja",
    highlight: "₹1 Crore Revenue • 9 Patents",
    description: "High-cycle-life battery solutions for electric mobility and renewable energy storage."
  },
  {
    id: "galanto",
    sector: "HealthTech / MedTech",
    name: "Galanto Innovations Private Limited",
    founder: "Chandan Kumar Jha",
    highlight: "₹1.27 Crore Revenue • BIRAC BIG",
    description: "India's first hand rehabilitation active glove system for neurorehabilitation."
  },
  {
    id: "solnce",
    sector: "CleanTech / Solar",
    name: "Solnce Energy Private Limited",
    founder: "Yash Tarwadi",
    highlight: "₹129 Crore Revenue • Shark Tank",
    description: "India's first online solar bidding and reverse-auction marketplace platform."
  },
  {
    id: "kavitul",
    sector: "HealthTech",
    name: "Kavitul Technologies Private Limited",
    founder: "Ajinkya Puranik",
    highlight: "₹2.5 Crore Revenue • 1,500+ Doctors",
    description: "Portable ECG diagnostic device providing accessible cardiac screening."
  },
  {
    id: "nexactly",
    sector: "MedTech / AI",
    name: "Nexactly AI Solutions (RehabVeda)",
    founder: "Shyam Parmar",
    highlight: "Raised ₹1.8 Crore • Shark Tank",
    description: "AI-powered neurorehabilitation system using EEG headbands and smart gloves."
  },
  {
    id: "yield-pro",
    sector: "AgriTech",
    name: "Yield Pro Earth Private Limited",
    founder: "Ram Samir Mehta",
    highlight: "₹4.5 Crore Revenue • 5,000+ Farmers",
    description: "Lightweight, portable flexible irrigation pipes reducing water wastage."
  },
  {
    id: "zebralearn",
    sector: "EdTech",
    name: "ZebraLearn Private Limited",
    founder: "Anurag Sundarka",
    highlight: "₹25 Crore Revenue • 250K+ Learners",
    description: "Visual books, audiobooks, and AI learning companion zAI for complex topics."
  },
  {
    id: "story-tailor",
    sector: "D2C / Lifestyle",
    name: "Story Tailor Kids Private Limited",
    founder: "Krishna Siddhpura",
    highlight: "₹70 Lakhs Revenue • IDEABAAZ Deal",
    description: "Indian heritage-inspired pure cotton kidswear with integrated cultural storytelling."
  },
  {
    id: "learnkin",
    sector: "EdTech / Early Childhood",
    name: "Learnkin Private Limited",
    founder: "Learnkin Team",
    highlight: "₹1.16 Crore Revenue",
    description: "NEP-aligned early learning activity kits and transdisciplinary music curriculum."
  },
  {
    id: "onespace",
    sector: "Interior Tech",
    name: "OneSpace Interior Private Limited",
    founder: "Bhumi Shah",
    highlight: "₹5.6 Crore Revenue • 350+ Projects",
    description: "Turnkey smart home interiors with 3D visualization and 36-point quality audit."
  },
  {
    id: "jp-perfumery",
    sector: "Consumer Goods",
    name: "JP Perfumery Works Private Limited",
    founder: "Hardik Buddhdev",
    highlight: "₹3.3 Crore Revenue • 90+ Yr Legacy",
    description: "Heritage brand producing authentic incense sticks, dhoop, and aromatic products."
  },
  {
    id: "voldebug",
    sector: "Cybersecurity / GovTech",
    name: "Voldebug Innovations Private Limited",
    founder: "Meet Bisht",
    highlight: "₹200+ Crore Recovered",
    description: "Smart Investigation System (SIS) for OSINT, digital forensics, and cybercrime recovery."
  },
  {
    id: "anytrip",
    sector: "TravelTech",
    name: "AnyTrip India (FlyAnyTrip)",
    founder: "Vibhu Panchal & Anshuman Singh",
    highlight: "₹4.37 Crore Revenue",
    description: "Transparent travel booking platform for flights, hotels, and visas with zero hidden fees."
  },
  {
    id: "crunchy-wavez",
    sector: "FoodTech / FMCG",
    name: "Shiv Hari Chips (Crunchy Wavez)",
    founder: "Devanshi Bhatt & Parth Parekh",
    highlight: "Raised ₹30 Lakhs",
    description: "Healthy sun-dried and roasted non-fried potato chips in authentic Indian flavors."
  },
  {
    id: "furno-foods",
    sector: "FoodTech",
    name: "Furno Foods Private Limited",
    founder: "Shachit Shriwastav",
    highlight: "₹2.5 Crore Revenue",
    description: "Standardized food processing solutions solving labor, consistency, and operational scaling issues."
  },
  {
    id: "kasturi-dori",
    sector: "D2C / Handcraft",
    name: "Kasturi Dori (Dori Handcraft)",
    founder: "Tushar Ahir",
    highlight: "Raised ₹20 Lakhs",
    description: "Handcrafted artisanal macramé home decor products blending traditional weaving with modern aesthetics."
  },
  {
    id: "docsymedsy",
    sector: "HealthTech",
    name: "DocsyMedsy Health Tech (THS)",
    founder: "Vijay Kantharia",
    highlight: "₹3.03 Crore Revenue",
    description: "Mobile Medical Vans (MMVs) and digital health platform for onsite checkups and online consultations."
  },
  {
    id: "airx",
    sector: "CleanTech",
    name: "AirX Innovations Private Limited",
    founder: "Pratik Patel",
    highlight: "Forbes Featured • 500+ Systems",
    description: "Patented microalgae-powered air purification and carbon capture systems."
  }
];


