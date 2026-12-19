import { Article, Author, BreakingNewsItem, Category } from "@/types/news";

export const CATEGORIES: Category[] = [
  {
    slug: "entertainment",
    name: "Entertainment",
    description:
      "Film, television, music, celebrity news, and the stories behind the screen and stage.",
    accentClass: "text-fuchsia-700 bg-fuchsia-50 border-fuchsia-200",
  },
  {
    slug: "travel",
    name: "Travel",
    description:
      "Destinations, travel guides, transport, and the people and places worth the journey.",
    accentClass: "text-teal-700 bg-teal-50 border-teal-200",
  },
  {
    slug: "fashion",
    name: "Fashion",
    description:
      "Runways, designers, street style, beauty, and the business of what we wear.",
    accentClass: "text-pink-700 bg-pink-50 border-pink-200",
  },
  {
    slug: "business",
    name: "Business",
    description:
      "Global markets, central bank policy, industrial strategy, corporate governance, and the evolving world of work.",
    accentClass: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  {
    slug: "lifestyle",
    name: "Lifestyle",
    description:
      "Health, food, home, relationships, and ideas for living well.",
    accentClass: "text-orange-700 bg-orange-50 border-orange-200",
  },
  {
    slug: "politics",
    name: "Political News",
    description:
      "Legislative debates, regulatory policy, elections, and public governance examined with rigor and context.",
    accentClass: "text-rose-700 bg-rose-50 border-rose-200",
  },
  {
    slug: "auto",
    name: "Auto",
    description:
      "New launches, reviews, electric vehicles, motorsport, and the future of mobility.",
    accentClass: "text-slate-700 bg-slate-50 border-slate-200",
  },
  {
    slug: "podcast",
    name: "Podcast",
    description:
      "Listen to our newsroom: interviews, explainers, and conversations on the day's biggest stories.",
    accentClass: "text-violet-700 bg-violet-50 border-violet-200",
  },
  {
    slug: "opinion",
    name: "Opinion",
    description:
      "Columns, analysis and arguments from our writers and guest contributors.",
    accentClass: "text-amber-800 bg-amber-50 border-amber-200",
  },
  {
    slug: "world",
    name: "World",
    description:
      "International dispatches, geopolitical shifts, climate resilience, and cross-border infrastructure from correspondents around the globe.",
    accentClass: "text-sky-700 bg-sky-50 border-sky-200",
    inMoreMenu: true,
  },
  {
    slug: "technology",
    name: "Technology",
    description:
      "Deep reporting on artificial intelligence, semiconductor breakthroughs, cybersecurity, and the systems reshaping modern life.",
    accentClass: "text-indigo-700 bg-indigo-50 border-indigo-200",
    inMoreMenu: true,
  },
  {
    slug: "science",
    name: "Science",
    description:
      "Space exploration, climate research, biotechnology, and fundamental discoveries pushing human understanding forward.",
    accentClass: "text-cyan-700 bg-cyan-50 border-cyan-200",
    inMoreMenu: true,
  },
  {
    slug: "culture",
    name: "Culture",
    description:
      "Architecture, cinema, literature, design, and the creative movements defining contemporary society.",
    accentClass: "text-amber-800 bg-amber-50 border-amber-200",
    inMoreMenu: true,
  },
  {
    slug: "sports",
    name: "Sports",
    description:
      "Championship coverage, tactical analysis, athlete profiles, and the business of global athletics.",
    accentClass: "text-green-700 bg-green-50 border-green-200",
    inMoreMenu: true,
  },
];

const AUTHORS: Record<string, Author> = {
  elena: {
    id: "author-elena",
    name: "Elena Rostova",
    role: "Chief Energy & Global Affairs Correspondent",
    avatarInitials: "ER",
    bio: "Elena covers international energy alliances, infrastructure diplomacy, and climate transition policy across Europe and Asia.",
  },
  marcus: {
    id: "author-marcus",
    name: "Marcus Vance",
    role: "Senior Semiconductor & AI Editor",
    avatarInitials: "MV",
    bio: "Marcus reports on silicon fabrication, compute economics, and frontier artificial intelligence systems.",
  },
  priya: {
    id: "author-priya",
    name: "Priya Nair",
    role: "Global Markets & Monetary Policy Reporter",
    avatarInitials: "PN",
    bio: "Priya tracks sovereign debt, central banks, and cross-border capital flows from London and Singapore.",
  },
  david: {
    id: "author-david",
    name: "Dr. David Chen",
    role: "Space & Physical Sciences Correspondent",
    avatarInitials: "DC",
    bio: "Astrophysicist turned science journalist covering orbital observatories, planetary science, and fusion research.",
  },
  claire: {
    id: "author-claire",
    name: "Claire Beaumont",
    role: "Parliamentary & Policy Bureau Chief",
    avatarInitials: "CB",
    bio: "Claire covers digital regulation, constitutional law, and multilateral treaties.",
  },
  mateo: {
    id: "author-mateo",
    name: "Mateo Silva",
    role: "Culture, Design & Sports Features Writer",
    avatarInitials: "MS",
    bio: "Mateo writes long-form essays on urban architecture, archival cinema, and international football.",
  },
};

export const ARTICLES: Article[] = [
  {
    id: "art-01",
    slug: "transcontinental-clean-power-grid-accord-signed",
    title: "Fourteen Nations Sign Historic Accord to Link Transcontinental Clean Power Grids",
    subtitle:
      "The landmark infrastructure pact aims to balance solar and offshore wind surpluses across time zones using ultra-high-voltage subsea corridors.",
    excerpt:
      "Energy ministers agreed on shared technical standards and $180 billion in financing guarantees to connect regional renewable networks across three continents.",
    pullQuote:
      "When the sun sets over one industrial basin, high-voltage interconnectors allow noon-hour solar from two time zones west to keep factories running without fossil backup.",
    content: [
      "GENEVA — Fourteen countries finalized a sweeping infrastructure treaty on Thursday to link their high-voltage electricity transmission grids across borders and under seas, marking one of the most ambitious energy security initiatives of the decade.",
      "Under the Transcontinental Grid Accord, participating governments committed to common grid-balancing protocols, streamlined maritime permitting, and $180 billion in joint sovereign loan guarantees over the next eight years. Construction on the first two ultra-high-voltage direct-current subsea cables is scheduled to begin early next spring.",
      "Engineers involved in drafting the blueprint say long-distance interconnection solves renewable energy's oldest bottleneck: geographic intermittency. By linking windswept northern coastlines with high-irradiance southern deserts across multiple time zones, grid operators can route surplus electricity instantaneously rather than curtailing generation or firing up gas peaking plants.",
      "Still, major supply-chain hurdles remain. Transformer factories and specialized cable-laying vessels are booked years in advance, prompting signatories to include co-investment incentives for domestic electrical equipment manufacturing.",
      "Independent energy economists estimate that once phase one comes online, wholesale power price volatility across participating markets could drop by up to 28 percent while cutting annual carbon emissions by hundreds of millions of metric tons.",
    ],
    category: "world",
    author: AUTHORS.elena,
    publishedAt: "2026-12-10T16:30:00Z",
    readingTimeMinutes: 6,
    imageUrl: "/images/articles/energy-grid.svg",
    imageCaption:
      "Illustration of high-voltage transmission corridors linking offshore wind and solar generation hubs across time zones.",
    tags: ["Clean Energy", "Infrastructure", "Geopolitics", "Climate"],
    isFeaturedHero: true,
    isBreaking: true,
    isTrending: true,
  },
  {
    id: "art-02",
    slug: "photonic-interconnects-cut-ai-datacenter-power-nearly-in-half",
    title: "Optical Chip Interconnects Move From Lab to Foundry, Slashing AI Cluster Power Draw",
    subtitle:
      "Replacing copper traces with silicon photonics inside server racks promises a generational leap in bandwidth per watt.",
    excerpt:
      "Two leading semiconductor foundries unveiled production-ready co-packaged optics designed to eliminate data bottlenecks between thousands of AI accelerators.",
    pullQuote:
      "Moving electrons across copper consumes nearly as much energy as the matrix math itself; light changes the thermodynamics of scale-out computing.",
    content: [
      "TAIPEI — For years, chip designers warned that copper wiring would hit a physical wall as artificial intelligence clusters scaled into hundreds of thousands of processors. This week, silicon photonics took its most decisive step yet onto commercial manufacturing lines.",
      "Two major semiconductor foundries demonstrated standardized co-packaged optical modules integrated directly beside compute dies, transmitting terabits of data per second via laser pulses over glass fibers instead of electrical signals over copper.",
      "Early benchmarks audited by enterprise cloud operators show rack-to-rack communication latency dropping by 40 percent while total networking power consumption fell by nearly half compared with conventional pluggable transceivers.",
      "Hardware architects note that lower thermal density also simplifies cooling layouts, allowing data centers to pack dense training clusters into existing metropolitan power envelopes without requiring new substation builds.",
    ],
    category: "technology",
    author: AUTHORS.marcus,
    publishedAt: "2026-12-10T15:10:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/ai-chips.svg",
    imageCaption:
      "Conceptual schematic of co-packaged silicon photonics routing laser channels directly into next-generation compute wafers.",
    tags: ["Semiconductors", "Artificial Intelligence", "Silicon Photonics", "Hardware"],
    isSubHero: true,
    isBreaking: true,
    isTrending: true,
  },
  {
    id: "art-03",
    slug: "central-banks-signal-steady-rates-amid-manufacturing-rebound",
    title: "Global Bond Markets Stabilize as Central Banks Signal Patient Stance Through Q1",
    subtitle:
      "Cooling services inflation paired with resilient capital expenditure gives policymakers room to hold benchmark rates steady.",
    excerpt:
      "Sovereign yields eased across major financial hubs after coordinated economic projections pointed to balanced industrial growth.",
    content: [
      "LONDON — Sovereign bond markets rallied modestly on Thursday after monetary policymakers in three major economies signaled that interest rates are likely to remain anchored at neutral levels through the opening quarter of the new year.",
      "Updated quarterly forecasts cited moderating shelter and services inflation alongside a stronger-than-expected rebound in precision manufacturing, grid hardware, and logistics automation.",
      "Portfolio managers noted that predictable borrowing costs have unlocked a wave of corporate capital expenditure that had remained sidelined for nearly two years, particularly among mid-cap industrial firms.",
      "Currency strategists cautioned, however, that divergent fiscal budgets could still reintroduce volatility in foreign-exchange markets if energy or shipping costs spike unexpectedly during winter.",
    ],
    category: "business",
    author: AUTHORS.priya,
    publishedAt: "2026-12-10T13:45:00Z",
    readingTimeMinutes: 4,
    imageUrl: "/images/articles/global-markets.svg",
    imageCaption:
      "Benchmark industrial and sovereign bond indices closed higher across European and Asian trading sessions.",
    tags: ["Central Banks", "Markets", "Macroeconomics", "Manufacturing"],
    isSubHero: true,
    isTrending: true,
  },
  {
    id: "art-04",
    slug: "orbital-spectrograph-detects-water-clouds-temperate-exoplanet",
    title: "Deep-Space Spectrograph Confirms Layered Water Vapor Clouds on Nearby Temperate Exoplanet",
    subtitle:
      "High-resolution infrared transit readings reveal active atmospheric circulation 48 light-years from Earth.",
    excerpt:
      "Astronomers captured unambiguous chemical signatures of water droplets and carbon dioxide in the upper atmosphere of a rocky super-Earth.",
    pullQuote:
      "For the first time, we aren't just detecting isolated molecules—we are mapping weather patterns across alien skies.",
    content: [
      "PASADENA — An international consortium of astrophysicists announced the clearest atmospheric profile ever recorded for a rocky exoplanet orbiting within its star's temperate zone, confirming layered water-vapor clouds and active day-to-night wind circulation.",
      "By combining twelve consecutive orbital transit observations from space-based infrared spectrographs, researchers separated starlight filtered through the planet's thin atmospheric limb from background stellar flare noise.",
      "The target world, roughly 1.6 times Earth's radius and orbiting a quiet red dwarf 48 light-years away, showed distinct absorption bands for water vapor, methane equilibrium traces, and carbon dioxide at pressures consistent with stable cloud decks.",
      "Mission scientists emphasized that atmospheric water clouds do not by themselves prove surface oceans or biological activity, but establish a benchmark methodology for surveying dozens of rocky neighbors over the coming decade.",
    ],
    category: "science",
    author: AUTHORS.david,
    publishedAt: "2026-12-10T12:20:00Z",
    readingTimeMinutes: 6,
    imageUrl: "/images/articles/deep-space.svg",
    imageCaption:
      "Artist's rendering of infrared transit spectroscopy probing the cloud deck of a temperate rocky super-Earth.",
    tags: ["Astronomy", "Exoplanets", "Space Exploration", "Astrophysics"],
    isSubHero: true,
    isTrending: true,
  },
  {
    id: "art-05",
    slug: "parliamentary-coalition-unveils-algorithmic-transparency-bill",
    title: "Bipartisan Lawmakers Introduce Public Audit Standards for Automated Civic Systems",
    subtitle:
      "The legislation requires independent testing whenever software assists with healthcare eligibility, transit scheduling, or tax reviews.",
    excerpt:
      "Civil liberties advocates and municipal CIOs praised clear procurement rules aimed at preventing opaque black-box decision-making.",
    content: [
      "BRUSSELS — A cross-party legislative committee unveiled comprehensive procurement legislation requiring public agencies to publish plain-language reliability audits before deploying automated decision software in essential public services.",
      "Unlike earlier broad regulatory proposals, the Civic Systems Accountability Bill focuses strictly on government contractors whose software ranks, approves, or flags citizens in healthcare, housing, municipal transit, and tax administration.",
      "Vendors bidding on public tenders will be required to document error rates across demographic groups, maintain human appeal pathways with a 72-hour response guarantee, and log model updates in an open public registry.",
      "Municipal technology directors welcomed the standardized compliance checklist, arguing that uniform national baselines eliminate patchwork city-by-city contract disputes.",
    ],
    category: "politics",
    author: AUTHORS.claire,
    publishedAt: "2026-12-10T11:05:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/diplomacy-hall.svg",
    imageCaption:
      "Lawmakers outlined uniform public audit rules for automated software used in municipal and national agencies.",
    tags: ["Digital Policy", "Legislation", "Public Sector", "Governance"],
    isBreaking: true,
    isTrending: true,
  },
  {
    id: "art-06",
    slug: "night-trains-return-with-sleeper-cabins-and-300kmh-corridors",
    title: "Overnight High-Speed Rail Enters a Golden Revival Across Continental Corridors",
    subtitle:
      "New tilting sleeper coaches and unified cross-border ticketing are turning thousand-kilometer journeys into hotel-grade overnight trips.",
    excerpt:
      "Passenger bookings on long-distance sleeper routes jumped 34 percent this year as travelers swap short-haul morning flights for city-center arrivals.",
    content: [
      "VIENNA — At 9:40 p.m., commuters boarding at Vienna's main station step into acoustic-insulated private pods equipped with full-length beds, fold-down desks, and induction charging—then wake up over espresso pulling into Amsterdam or Rome.",
      "After decades of decline in the era of budget airlines, overnight rail is undergoing a structural renaissance fueled by next-generation rolling stock and integrated cross-border booking platforms that finally stitch together multiple national rail operators on a single ticket.",
      "Business travelers now make up nearly two-fifths of weekday cabin reservations, drawn by dependable 8:00 a.m. downtown arrivals that bypass airport security queues and early-morning cab rides.",
    ],
    category: "world",
    author: AUTHORS.mateo,
    publishedAt: "2026-12-10T09:50:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/urban-transit.svg",
    imageCaption:
      "Next-generation aerodynamic sleeper trains are expanding cross-border overnight routes between major capitals.",
    tags: ["Rail", "Transportation", "Urbanism", "Travel"],
  },
  {
    id: "art-07",
    slug: "open-source-local-ai-models-transform-offline-field-medicine",
    title: "Compact Offline Diagnostic Tools Help Rural Clinics Triage Patients Without Cloud Access",
    subtitle:
      "Lightweight medical imaging and translation assistants running on ruggedized tablets are cutting referral delays in remote districts.",
    excerpt:
      "Clinicians tested edge-deployed software across 90 rural health posts, speeding up ultrasound and retinal screening reviews.",
    content: [
      "NAIROBI — In remote highland clinics where cellular data drops out during monsoon storms, cloud-dependent healthcare software is often unusable when nurses need it most.",
      "Over the past twelve months, public health researchers piloted compact, locally executed diagnostic assistants running entirely on battery-powered tablets connected to handheld ultrasound probes.",
      "All final clinical decisions remain with licensed physicians via store-and-forward review, yet instant image-quality guidance at the bedside reduced repeat patient visits by 46 percent across the 90 participating clinics.",
    ],
    category: "technology",
    author: AUTHORS.marcus,
    publishedAt: "2026-12-10T08:30:00Z",
    readingTimeMinutes: 4,
    imageUrl: "/images/articles/ai-chips.svg",
    imageCaption:
      "On-device compute chips enable real-time medical imaging checks in clinics without reliable internet connectivity.",
    tags: ["Edge Computing", "Digital Health", "Open Source"],
  },
  {
    id: "art-08",
    slug: "port-automation-and-green-methanol-ships-reshape-maritime-trade",
    title: "Container Lines Accelerate Dual-Fuel Methanol Fleets as Port Turnaround Times Drop",
    subtitle:
      "Long-term fuel supply contracts and automated quay cranes are rewriting unit economics along major East-West shipping lanes.",
    excerpt:
      "Maritime operators placed record orders for cleaner propulsion vessels while upgrading digital customs clearance at twenty deep-water ports.",
    content: [
      "SINGAPORE — Global container carriers delivered thirty-two dual-fuel green-methanol vessels in the second half of the year, pairing cleaner marine propulsion with predictive berth-scheduling systems that cut idle anchorage waits.",
      "By synchronizing vessel speeds days before arrival with automated rail transfers onshore, port authorities trimmed average container dwell times by 19 hours while burning significantly less bunker fuel at sea.",
      "Supply chain directors at major retailers say more reliable port throughput has allowed warehouses to pare back costly emergency buffer inventories ahead of seasonal peaks.",
    ],
    category: "business",
    author: AUTHORS.priya,
    publishedAt: "2026-12-09T21:15:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/global-markets.svg",
    imageCaption:
      "Synchronized port logistics and alternative marine fuels are reshaping international freight corridors.",
    tags: ["Supply Chain", "Shipping", "Trade", "Clean Tech"],
  },
  {
    id: "art-09",
    slug: "municipal-budget-reforms-tie-housing-grants-to-transit-zoning",
    title: "National Infrastructure Fund Links Municipal Grants Directly to Transit-Oriented Housing",
    subtitle:
      "Cities that approve mid-rise apartments within 800 meters of rail hubs qualify for fast-tracked water and transit upgrades.",
    excerpt:
      "Mayors from forty metropolitan regions signed onto the incentive program during its opening enrollment window.",
    content: [
      "OTTAWA — Housing and transport ministries unveiled a unified municipal funding formula this week that rewards cities for permitting mixed-use residential construction near existing commuter rail and bus rapid transit lines.",
      "Rather than issuing isolated grants for roads and housing separately, the program bundles utility modernization subsidies for municipalities that streamline permitting within half-mile station corridors.",
      "Urban economists say tying infrastructure dollars to gentle density incentives aligns regional commuter capacity with neighborhood affordability goals.",
    ],
    category: "politics",
    author: AUTHORS.claire,
    publishedAt: "2026-12-09T18:40:00Z",
    readingTimeMinutes: 4,
    imageUrl: "/images/articles/diplomacy-hall.svg",
    imageCaption:
      "Policy reforms pair transit expansion funding with streamlined housing approvals near station hubs.",
    tags: ["Housing Policy", "Municipalities", "Infrastructure"],
  },
  {
    id: "art-10",
    slug: "deep-ocean-gliders-map-antarctic-current-heat-exchange",
    title: "Autonomous Deep-Ocean Gliders Map Hidden Eddies Beneath Antarctic Sea Ice",
    subtitle:
      "A fleet of 120 low-power robotic floats transmitted continuous salinity and thermal profiles through the polar winter.",
    excerpt:
      "Oceanographers closed a longstanding data gap in global climate models by measuring sub-surface heat transport year-round.",
    content: [
      "HOBART — Until recently, winter sea ice kept research vessels out of key sectors of the Southern Ocean for half the year, leaving oceanographers blind to seasonal shifts in deep-water currents.",
      "Now, an international deployment of 120 acoustic-navigated underwater gliders has returned an unbroken twelve-month dataset capturing fine-scale eddies thousands of meters below the ice pack.",
      "The measurements give climate physicists much sharper constraints on how the Southern Ocean absorbs atmospheric carbon and redistributes heat toward equatorial waters.",
    ],
    category: "science",
    author: AUTHORS.david,
    publishedAt: "2026-12-09T16:10:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/energy-grid.svg",
    imageCaption:
      "Autonomous oceanographic floats surfaced at ice leads to relay high-resolution polar winter measurements.",
    tags: ["Oceanography", "Climate Science", "Robotics"],
  },
  {
    id: "art-11",
    slug: "lost-1960s-nitrate-and-acetate-world-cinema-reels-restored-in-4k",
    title: "Inside the Vaults Restoring Forgotten 1960s World Cinema Frame by Frame",
    subtitle:
      "Archivists in Bologna, Dakar, and Mumbai teamed up to rescue fragile camera negatives once presumed lost to humidity and time.",
    excerpt:
      "Eighteen landmark independent films will tour repertory theaters worldwide this winter before entering public digital archives.",
    pullQuote:
      "Film restoration isn't nostalgia—it is recovering whole chapters of twentieth-century visual history that never made it onto home video.",
    content: [
      "BOLOGNA — Beneath vaulted brick ceilings cooled to a precise twelve degrees Celsius, preservation specialists carefully feed warped 35mm reels through sprocketless ultrasonic scanners.",
      "Over three years, an alliance of film foundations across three continents tracked down surviving interpositives and magnetic sound stems for eighteen mid-century features from West Africa, South Asia, and Latin America.",
      "Using photochemical repair followed by manual digital dust removal that preserves natural silver-halide grain, the team restored vibrant color palettes and dialogue tracks for theatrical premieres beginning next month.",
    ],
    category: "culture",
    author: AUTHORS.mateo,
    publishedAt: "2026-12-09T14:00:00Z",
    readingTimeMinutes: 6,
    imageUrl: "/images/articles/modern-cinema.svg",
    imageCaption:
      "Archival laboratories combined photochemical conservation with non-invasive 4K optical scanning.",
    tags: ["Cinema", "Archives", "Film Restoration", "Arts"],
  },
  {
    id: "art-12",
    slug: "timber-civic-libraries-become-neighborhood-living-rooms",
    title: "Mass-Timber Public Libraries Are Redefining the Civic Architecture of Mid-Sized Cities",
    subtitle:
      "Warm acoustics, recording studios, tool libraries, and sunlit reading halls are drawing record foot traffic across generations.",
    excerpt:
      "Architects are blending cross-laminated timber construction with flexible community spaces that stay lively from morning to night.",
    content: [
      "OSLO — Step inside the newest generation of municipal libraries and the old hush-only reading room has evolved into a layered civic commons: quiet timber-lined study alcoves above, bustling maker workshops, exhibition galleries, and neighborhood cafes below.",
      "Built primarily with locally sourced cross-laminated spruce and pine, these low-carbon civic landmarks slash embodied construction emissions while creating warm, naturally acoustic interiors.",
      "City librarians report weekday evening attendance up more than 50 percent compared with the aging concrete structures they replaced.",
    ],
    category: "culture",
    author: AUTHORS.mateo,
    publishedAt: "2026-12-09T11:30:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/modern-cinema.svg",
    imageCaption:
      "Cross-laminated timber halls bring warm daylight and low-carbon structural design to modern public libraries.",
    tags: ["Architecture", "Design", "Public Spaces"],
  },
  {
    id: "art-13",
    slug: "continental-cup-final-decided-by-tactical-midfield-masterclass",
    title: "High-Press Gamble Pays Off in stoppage Time to Seal Dramatic Continental Cup Final",
    subtitle:
      "An audacious triple substitution in the 78th minute flipped possession metrics and delivered a memorable 2-1 comeback under the floodlights.",
    excerpt:
      "Seventy-four thousand supporters witnessed a tactical chess match explode into end-to-end drama during the closing quarter hour.",
    content: [
      "LISBON — For seventy-five minutes, the Continental Cup final looked destined to belong to disciplined low-block defending. Then came one of the boldest touchline gambles in recent tournament memory.",
      "Trailing by a first-half set-piece header, the challengers introduced two inverted wingbacks and an academy teenager in attacking midfield, compressing the pitch within thirty-five meters of goal.",
      "The equalizer arrived four minutes later via a crisp one-touch triangle at the edge of the box, before a 92nd-minute counter-press forced the decisive turnover and sent the stadium into pandemonium.",
    ],
    category: "sports",
    author: AUTHORS.mateo,
    publishedAt: "2026-12-10T07:15:00Z",
    readingTimeMinutes: 4,
    imageUrl: "/images/articles/stadium-lights.svg",
    imageCaption:
      "Floodlights illuminated a dramatic stoppage-time comeback in front of 74,000 fans in Lisbon.",
    tags: ["Football", "Championship", "Tactics"],
    isBreaking: true,
  },
  {
    id: "art-14",
    slug: "biometric-workload-tracking-cuts-soft-tissue-injuries-pro-leagues",
    title: "How Smarter Recovery Protocols Cut Hamstring Injuries Across Top Athletic Leagues",
    subtitle:
      "Sports scientists shifted focus from raw GPS mileage to neuromuscular fatigue and sleep quality—keepings stars on the field in December.",
    excerpt:
      "Clubs adopting individualized recovery micro-cycles reported a 23 percent drop in non-contact muscle injuries mid-season.",
    content: [
      "MANCHESTER — Congested winter fixture calendars once meant inevitable injury crises by December. This season, several top-flight clubs are bucking the trend—not by training harder, but by measuring recovery more precisely.",
      "Performance directors combined force-plate jump diagnostics with travel-adjusted sleep schedules, pulling players out of high-speed sprint drills forty-eight hours before fatigue crosses risk thresholds.",
      "Coaches initially skeptical of resting healthy starters during midweek practice now credit higher squad availability for decisive late-game stamina.",
    ],
    category: "sports",
    author: AUTHORS.david,
    publishedAt: "2026-12-08T19:20:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/stadium-lights.svg",
    imageCaption:
      "Individualized neuromuscular recovery metrics are helping clubs navigate congested winter schedules.",
    tags: ["Sports Science", "Athletics", "Analytics"],
  },
  {
    id: "art-15",
    slug: "opinion-grid-permitting-speed-matters-more-than-subsidies",
    title: "Why Industrial Policy Now Depends on Grid Permitting Speed, Not Subsidies",
    subtitle:
      "Billions in incentives mean little if a transmission line takes a decade to approve.",
    excerpt:
      "Governments keep announcing generous clean-energy subsidies. The real bottleneck is the slow, fragmented process of approving the wires that carry the power.",
    content: [
      "Every few months another government unveils a headline-grabbing subsidy package for factories, batteries or solar parks. The money is real. The projects mostly are not, at least not yet.",
      "The reason is unglamorous: new plants need grid connections, and the queue to approve high-voltage lines now stretches for years in most large economies. A factory that can be built in eighteen months waits five years for power.",
      "If policymakers want industrial policy to work, the cheapest lever is not more money but faster, single-window permitting with fixed deadlines for every agency involved.",
    ],
    category: "opinion",
    author: AUTHORS.elena,
    publishedAt: "2026-12-10T18:00:00Z",
    readingTimeMinutes: 4,
    imageUrl: "/images/articles/energy-grid.svg",
    imageCaption: "Transmission corridors are the hidden constraint on new industry.",
    tags: ["Opinion", "Energy", "Policy"],
  },
  {
    id: "art-16",
    slug: "opinion-night-trains-serious-business-travel",
    title: "The Quiet Return of Night Trains as a Serious Business-Travel Alternative",
    subtitle:
      "Sleeper services are winning back travellers who are tired of airports and early alarms.",
    excerpt:
      "Overnight rail used to be a nostalgic novelty. Better carriages, smarter timetables and corporate travel budgets are turning it into a practical choice.",
    content: [
      "Ten years ago, a sleeper train was something you took once for the story. Today a growing number of business travellers book them because they arrive rested, in the city centre, at 7 a.m.",
      "The economics have shifted too. A night on the train replaces both a flight and a hotel room, and companies with emissions targets are noticing.",
      "Rail operators still need to fix booking systems and cross-border pricing. But the direction is clear: the night train is no longer a museum piece.",
    ],
    category: "opinion",
    author: AUTHORS.mateo,
    publishedAt: "2026-12-09T19:30:00Z",
    readingTimeMinutes: 4,
    imageUrl: "/images/articles/urban-transit.svg",
    imageCaption: "Sleeper services are being modernised across several networks.",
    tags: ["Opinion", "Travel", "Rail"],
  },
  {
    id: "art-17",
    slug: "opinion-transparent-model-audits-public-procurement",
    title: "Transparent Model Audits Are Becoming the New Baseline for Public Procurement",
    subtitle:
      "If the state buys automated systems, citizens deserve to know how they were tested.",
    excerpt:
      "Public agencies are adopting AI tools faster than they can explain them. Independent, published audits should be a condition of every contract.",
    content: [
      "When a city buys software that helps decide who gets a housing inspection or a benefits review, the stakes are public. So should the testing be.",
      "Several governments now require vendors to publish reliability and bias audits before a contract is signed. Early results suggest it improves the products, not just the paperwork.",
      "The objection that audits slow innovation misreads the situation: trust is what lets public institutions adopt new tools at all.",
    ],
    category: "opinion",
    author: AUTHORS.claire,
    publishedAt: "2026-12-09T09:00:00Z",
    readingTimeMinutes: 5,
    imageUrl: "/images/articles/diplomacy-hall.svg",
    imageCaption: "Procurement rules are catching up with automated decision systems.",
    tags: ["Opinion", "Technology", "Governance"],
  },
];

export const BREAKING_NEWS: BreakingNewsItem[] = [
  {
    id: "brk-1",
    breaking: true,
    label: "Energy Pact",
    headline:
      "14 nations sign $180B accord to link transcontinental renewable power grids via subsea corridors",
    articleSlug: "transcontinental-clean-power-grid-accord-signed",
    publishedAt: "2026-12-10T16:30:00Z",
  },
  {
    id: "brk-2",
    breaking: true,
    label: "Tech",
    headline:
      "Foundries unveil production silicon-photonics interconnects, cutting AI server rack network power nearly in half",
    articleSlug: "photonic-interconnects-cut-ai-datacenter-power-nearly-in-half",
    publishedAt: "2026-12-10T15:10:00Z",
  },
  {
    id: "brk-3",
    breaking: true,
    label: "Policy",
    headline:
      "Lawmakers introduce mandatory public reliability audits for automated government software systems",
    articleSlug: "parliamentary-coalition-unveils-algorithmic-transparency-bill",
    publishedAt: "2026-12-10T11:05:00Z",
  },
  {
    id: "brk-4",
    breaking: true,
    label: "Sports",
    headline:
      "Stoppage-time comeback seals dramatic 2-1 Continental Cup Final triumph in Lisbon",
    articleSlug: "continental-cup-final-decided-by-tactical-midfield-masterclass",
    publishedAt: "2026-12-10T07:15:00Z",
  },
];
