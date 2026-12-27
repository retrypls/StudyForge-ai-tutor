export interface Topic {
  id: string;
  grade: number;
  board: "CBSE" | "ICSE";
  subject: string;
  title: string;
  summary: string;
  keyPoints: string[];
  formula?: string;
  example?: string;
  related: string[];
}

export const GRADES = [8, 9, 10, 11, 12] as const;
export const BOARDS = ["CBSE", "ICSE"] as const;

export const SUBJECTS = [
  "Mathematics",
  "Science",
  "Social Science",
  "English",
] as const;

export const TOPICS: Topic[] = [
  {
    id: "m8-algebra",
    grade: 8,
    board: "CBSE",
    subject: "Mathematics",
    title: "Algebraic identities and factorisation",
    summary:
      "Identities let you expand or factor expressions quickly instead of multiplying term by term.",
    keyPoints: [
      "(a+b)^2 = a^2 + 2ab + b^2",
      "(a-b)^2 = a^2 - 2ab + b^2",
      "(a+b)(a-b) = a^2 - b^2",
      "A perfect square like x^2 + 6x + 9 factors as (x+3)^2",
      "Always check by expanding the factors back",
    ],
    example: "Factorise x^2 + 10x + 25 = (x+5)^2.",
    related: ["m9-number-systems", "m10-quadratic"],
  },
  {
    id: "m8-linear",
    grade: 8,
    board: "CBSE",
    subject: "Mathematics",
    title: "Linear equations in one variable",
    summary:
      "An equation where the unknown appears only once, solved by keeping both sides balanced.",
    keyPoints: [
      "Move terms with the unknown to one side, constants to the other",
      "Numbers never change sign silently — they multiply both sides",
      "A linear equation has exactly one solution",
      "Check the answer in the original equation",
    ],
    example: "3x - 5 = 16  →  3x = 21  →  x = 7.",
    related: ["m8-algebra"],
  },
  {
    id: "m8-squares",
    grade: 8,
    board: "CBSE",
    subject: "Mathematics",
    title: "Squares and square roots",
    summary:
      "Squares describe areas and powers; square roots reverse that process for non-negative numbers.",
    keyPoints: [
      "Square of a number is always positive",
      "√a × √b = √(a×b)",
      "The square root of a perfect square is the original number",
      "Estimate square roots between consecutive squares",
    ],
    related: ["m8-algebra"],
  },
  {
    id: "m9-number-systems",
    grade: 9,
    board: "CBSE",
    subject: "Mathematics",
    title: "Number systems and rationalisation",
    summary:
      "Rationals are fractions of integers; irrational numbers like √2 never end and never repeat.",
    keyPoints: [
      "A rational number is p/q where q ≠ 0",
      "√2, √3 and π are irrational numbers",
      "Rationalising means removing the radical from a denominator",
      "Converting decimals to fractions: 0.75 = 3/4",
    ],
    example: "1/(√3 + √2) multiply by (√3 − √2)/(√3 − √2) = √3 − √2.",
    related: ["m9-polynomials", "m8-algebra"],
  },
  {
    id: "m9-polynomials",
    grade: 9,
    board: "CBSE",
    subject: "Mathematics",
    title: "Polynomials and factorisation",
    summary:
      "A polynomial is a sum of terms with non-negative integer powers of a variable.",
    keyPoints: [
      "Degree is the highest power of the variable",
      "Identities: (x+a)(x+b) = x^2 + (a+b)x + ab",
      "Division algorithm: p(x) = g(x)q(x) + r(x)",
      "Zeroes of a polynomial are the roots of p(x) = 0",
    ],
    related: ["m9-number-systems"],
  },
  {
    id: "m9-coordinate",
    grade: 9,
    board: "CBSE",
    subject: "Mathematics",
    title: "Coordinate geometry and graphs",
    summary:
      "A point (x, y) locates a position on a plane; graphs show how two quantities relate.",
    keyPoints: [
      "Quadrant signs: (+,+), (−,+), (−,−), (+,−)",
      "Distance between two points uses the Pythagorean theorem",
      "A linear graph is a straight line",
      "Read coordinates accurately off the axes",
    ],
    related: ["m10-quadratic"],
  },
  {
    id: "m10-quadratic",
    grade: 10,
    board: "CBSE",
    subject: "Mathematics",
    title: "Quadratic equations",
    summary:
      "An equation of the form ax^2 + bx + c = 0, solved by factorisation, completing the square or the quadratic formula.",
    keyPoints: [
      "Discriminant D = b^2 − 4ac decides the nature of roots",
      "D > 0 gives two real roots, D = 0 one repeated root, D < 0 none real",
      "Roots sum to −b/a and product is c/a",
      "Many real situations reduce to a quadratic",
    ],
    formula: "x = (−b ± √(b^2 − 4ac)) / 2a",
    example: "x^2 − 5x + 6 = 0 → (x−2)(x−3) = 0 → x = 2 or 3.",
    related: ["m9-polynomials", "m10-trig"],
  },
  {
    id: "m10-trig",
    grade: 10,
    board: "CBSE",
    subject: "Mathematics",
    title: "Trigonometry and trigonometrical identities",
    summary:
      "Trigonometry links angles to side lengths in right triangles.",
    keyPoints: [
      "sin θ = opposite/hypotenuse, cos θ = adjacent/hypotenuse, tan θ = opposite/adjacent",
      "sin^2θ + cos^2θ = 1",
      "tan θ = sin θ / cos θ",
      "Trigonometric ratios are fixed for a given angle, whatever the triangle size",
    ],
    related: ["m10-quadratic", "m11-trig-app"],
  },
  {
    id: "m10-circle",
    grade: 10,
    board: "CBSE",
    subject: "Mathematics",
    title: "Circles, tangents and chords",
    summary:
      "A tangent touches a circle at exactly one point and is perpendicular to the radius there.",
    keyPoints: [
      "The angle between a tangent and a chord equals the angle in the alternate segment",
      "Equal chords subtend equal angles at the centre",
      "Power of a point: external segment × whole secant = product of the two segments",
      "Two tangents from an external point are equal in length",
    ],
    related: ["m9-coordinate"],
  },
  {
    id: "m11-trig-app",
    grade: 11,
    board: "CBSE",
    subject: "Mathematics",
    title: "Trigonometric functions and graphs",
    summary:
      "Sine, cosine and tangent extend beyond triangles to all real angles, with standard period 2π.",
    keyPoints: [
      "Domains: sin and cos accept all real numbers; tan excludes odd multiples of π/2",
      "General solutions: sin x = sin y → x = nπ + (−1)^n y",
      "Graphs repeat every 2π for sin and cos, every π for tan",
      "sin(x + π) = −sin x, cos(x + π) = −cos x",
    ],
    related: ["m10-trig", "m11-quadratic"],
  },
  {
    id: "m11-quadratic",
    grade: 11,
    board: "CBSE",
    subject: "Mathematics",
    title: "Quadratic equations and sequences",
    summary:
      "Progressions are sequences where each term follows a rule; arithmetic progressions have a constant difference.",
    keyPoints: [
      "nth term of an AP: a + (n−1)d",
      "Sum of n terms: n/2 × (2a + (n−1)d)",
      "For a quadratic equation, the sum of roots is −b/a",
      "Quadratic inequalities are solved by testing the sign between zeroes",
    ],
    related: ["m10-quadratic", "m11-trig-app"],
  },
  {
    id: "m12-calculus",
    grade: 12,
    board: "CBSE",
    subject: "Mathematics",
    title: "Limits, derivatives and their applications",
    summary:
      "The derivative measures the rate of change of a function at a point.",
    keyPoints: [
      "lim (x→a) of (x^2 − a^2)/(x − a) = 2a",
      "d/dx x^n = n x^(n−1)",
      "Product rule: (uv)' = u'v + uv'",
      "Rate problems: distance = speed × time, differentiate to relate rates",
    ],
    formula: "d/dx [f(x)/g(x)] = (f'g − fg') / g^2",
    example: "d/dx (3x^2 + 5x) = 6x + 5.",
    related: ["m12-integrals", "m11-quadratic"],
  },
  {
    id: "m12-integrals",
    grade: 12,
    board: "CBSE",
    subject: "Mathematics",
    title: "Integration and definite integrals",
    summary:
      "Integration finds the antiderivative; a definite integral gives the area between a curve and the x-axis.",
    keyPoints: [
      "∫ x^n dx = x^(n+1)/(n+1) + C",
      "Definite integral: ∫a^b f(x) dx = F(b) − F(a)",
      "Area under a curve above the x-axis is positive",
      "∫ 1/(a^2 + x^2) dx = (1/a) tan^−1(x/a) + C",
    ],
    related: ["m12-calculus"],
  },
  {
    id: "m12-probability",
    grade: 12,
    board: "CBSE",
    subject: "Mathematics",
    title: "Probability distributions",
    summary:
      "A random variable maps outcomes to numbers; a distribution lists the probabilities of each value.",
    keyPoints: [
      "For a binomial distribution, P(X = k) = C(n,k) p^k (1−p)^(n−k)",
      "Mean of binomial = np, variance = np(1−p)",
      "The sum of all probabilities equals 1",
      "Conditional probability: P(A|B) = P(A∩B)/P(B)",
    ],
    related: ["m11-quadratic", "m10-circle"],
  },
  {
    id: "p8-force",
    grade: 8,
    board: "CBSE",
    subject: "Science",
    title: "Force, pressure and motion",
    summary:
      "A force changes the state of motion of an object; pressure is force spread over an area.",
    keyPoints: [
      "Force is measured in newtons (N)",
      "Pressure = Force / Area (Pa)",
      "Balanced forces mean constant velocity, not necessarily rest",
      "Friction opposes relative motion between surfaces",
    ],
    formula: "P = F / A",
    related: ["p9-force-law", "c8-atomic"],
  },
  {
    id: "p8-light",
    grade: 8,
    board: "CBSE",
    subject: "Science",
    title: "Light and the human eye",
    summary:
      "Light travels in straight lines and forms images; the eye focuses them on the retina.",
    keyPoints: [
      "Light travels at about 3 × 10^8 m/s",
      "Regular reflection gives images; diffused reflection scatters light",
      "The eye's lens focuses light on the retina",
      "Dispersion splits white light into seven colours",
    ],
    related: ["p9-light"],
  },
  {
    id: "c8-atomic",
    grade: 8,
    board: "CBSE",
    subject: "Science",
    title: "Matter, atoms and molecules",
    summary:
      "All matter is made of atoms; molecules are atoms bonded together.",
    keyPoints: [
      "Dalton proposed the atomic theory",
      "Isotopes have the same protons but different neutrons",
      "Chemical change forms new substances; physical change does not",
      "Law of conservation of mass: mass is neither created nor destroyed in a reaction",
    ],
    related: ["p8-force", "c9-atoms"],
  },
  {
    id: "p9-force-law",
    grade: 9,
    board: "CBSE",
    subject: "Science",
    title: "Motion and Newton's laws",
    summary:
      "Newton's three laws describe inertia, F = ma, and action-reaction pairs.",
    keyPoints: [
      "An object continues in its state of rest or uniform motion unless a net force acts",
      "F = ma; acceleration is the rate of change of velocity",
      "Third law pairs act on different bodies and never cancel",
      "Momentum p = mv is conserved in an isolated collision",
    ],
    formula: "F = m × a",
    related: ["p8-force", "p10-light"],
  },
  {
    id: "p9-light",
    grade: 9,
    board: "CBSE",
    subject: "Science",
    title: "Reflection, refraction and the human eye",
    summary:
      "Mirrors form images by reflection; lenses form images by refraction.",
    keyPoints: [
      "v = u + f for mirror and lens problems (sign convention applies)",
      "Magnification m = −v/u; |m| > 1 means enlarged",
      "Power of a lens P = 1/f in dioptres",
      "Defects: myopia (near-sighted), hypermetropia (far-sighted), presbyopia, astigmatism",
    ],
    formula: "1/f = 1/v − 1/u",
    related: ["p8-light", "p10-electricity"],
  },
  {
    id: "c9-atoms",
    grade: 9,
    board: "CBSE",
    subject: "Science",
    title: "Structure of the atom and the periodic table",
    summary:
      "The atom has a nucleus of protons and neutrons with electrons around it; the periodic table arranges elements by properties.",
    keyPoints: [
      "Atomic number = number of protons; it fixes the element",
      "Mass number = protons + neutrons",
      "Groups share similar outer-shell electron configurations",
      "Valency comes from the number of outer electrons",
    ],
    related: ["c8-atomic", "c10-periodic"],
  },
  {
    id: "p10-electricity",
    grade: 10,
    board: "CBSE",
    subject: "Science",
    title: "Electricity",
    summary:
      "Current flows through a circuit because of a potential difference; resistance opposes it.",
    keyPoints: [
      "V = IR; power P = VI = I^2R = V^2/R",
      "Resistors in series add; in parallel they add as reciprocals",
      "Electric power is measured in watts (W), energy in kWh",
      "Domestic circuits use 230 V, 50 Hz supply with a fuse and earth wire",
    ],
    formula: "P = V × I = I^2 × R",
    related: ["p9-light", "p11-electricity"],
  },
  {
    id: "p10-light",
    grade: 10,
    board: "CBSE",
    subject: "Science",
    title: "Light: reflection, refraction and lenses",
    summary:
      "Ray optics explains images formed by mirrors and lenses through geometric construction.",
    keyPoints: [
      "Newton's first corpuscular theory vs wave theory",
      "Sign convention: distances measured against the incident light are negative",
      "Refractive index = speed in air / speed in medium",
      "Refraction through a prism disperses white light",
    ],
    related: ["p9-light", "p10-electricity"],
  },
  {
    id: "c10-periodic",
    grade: 10,
    board: "CBSE",
    subject: "Science",
    title: "Chemical reactions and periodicity",
    summary:
      "Balanced equations conserve mass; periodic trends follow from electron configuration.",
    keyPoints: [
      "Balance atoms first, then adjust coefficients only",
      "Oxidation is gain of oxygen or loss of electrons; reduction is the reverse",
      "Across a period, atomic size decreases and electronegativity increases",
      "Exothermic releases heat, endothermic absorbs it",
    ],
    related: ["c9-atoms", "c11-double"],
  },
  {
    id: "p11-electricity",
    grade: 11,
    board: "CBSE",
    subject: "Science",
    title: "Electric current and its effects",
    summary:
      "Current is the rate of flow of charge, driven by potential difference across a conductor.",
    keyPoints: [
      "I = Q/t; one ampere is one coulomb per second",
      "Resistance depends on length, area and resistivity of the material",
      "Ohm's law graph is a straight line through the origin",
      "Heating effect: H = I^2 R t",
    ],
    formula: "H = I² R t",
    related: ["p10-electricity", "p12-EM"],
  },
  {
    id: "c11-double",
    grade: 11,
    board: "CBSE",
    subject: "Science",
    title: "Organic chemistry: structure and bonding",
    summary:
      "Carbon forms chains, branches and rings because it makes four strong covalent bonds.",
    keyPoints: [
      "Single, double and triple bonds give alkanes, alkenes and alkynes",
      "Isomers share a molecular formula but differ in structure",
      "Homologous series differ by CH2",
      "Functional groups define the behaviour of a compound",
    ],
    related: ["c10-periodic", "c12-organic"],
  },
  {
    id: "p12-EM",
    grade: 12,
    board: "CBSE",
    subject: "Science",
    title: "Electromagnetic waves and optics",
    summary:
      "The electromagnetic spectrum runs from radio waves to gamma rays, ordered by frequency and wavelength.",
    keyPoints: [
      "c = fλ; all EM waves travel at the speed of light in vacuum",
      "Interference and diffraction show the wave nature of light",
      "Refractive index and lens formula apply to optical instruments",
      "Microscope magnifies tiny objects, telescope magnifies distant ones",
    ],
    formula: "c = f × λ",
    related: ["p11-electricity", "p12-rays"],
  },
  {
    id: "p12-rays",
    grade: 12,
    board: "CBSE",
    subject: "Science",
    title: "Dual nature of radiation and matter",
    summary:
      "Radiation behaves as particles (photons) and as waves; matter also has a wave character.",
    keyPoints: [
      "Photon energy E = hν, where h is the Planck constant",
      "Photoelectric effect: electrons are emitted only above a threshold frequency",
      "de Broglie wavelength λ = h/p for any moving particle",
      "Davisson–Germer experiment confirmed the wave nature of electrons",
    ],
    formula: "E = hν,  λ = h/p",
    related: ["p12-EM", "c12-organic"],
  },
  {
    id: "c12-organic",
    grade: 12,
    board: "CBSE",
    subject: "Science",
    title: "Organic chemistry: reactions and mechanisms",
    summary:
      "Substitution, addition, elimination and rearrangement cover most organic transformations.",
    keyPoints: [
      "SN1 and SN2 differ in mechanism and stereochemistry",
      "Markovnikov's rule predicts the major product of an addition",
      "Carboxylic acids are the strongest organic acids",
      "Tests: Lucas test for alcohols, Fehling's test for aldehydes",
    ],
    related: ["c11-double", "c10-periodic"],
  },
  {
    id: "h8-nationalism",
    grade: 8,
    board: "CBSE",
    subject: "Social Science",
    title: "The Making of the Nation (1870s–1947)",
    summary:
      "India's national movement grew from civic unity, rural mobilisation and the struggle for swaraj.",
    keyPoints: [
      "Non-Cooperation (1920–22) was withdrawn after Chauri Chaura",
      "Civil Disobedience began with the Dandi March of 1930",
      "The Simon Commission (1928) had no Indian member and sparked protests",
      "The Quit India resolution came in 1942, when Britain was occupied in WWII",
    ],
    related: ["h9-nationalism"],
  },
  {
    id: "h9-nationalism",
    grade: 9,
    board: "CBSE",
    subject: "Social Science",
    title: "Nationalism in Europe",
    summary:
      "The nineteenth century saw liberal nationalism reshape Europe through unification and new constitutions.",
    keyPoints: [
      "The French Revolution transferred sovereignty from the monarchy to the people",
      "Giuseppe Mazzini founded Young Italy in Marseilles",
      "German unification in 1871 ended Prussian dominance of the German states",
      "Culture — art, poetry, music — was used to shape nationalist feelings",
    ],
    related: ["h8-nationalism", "h10-nationalism"],
  },
  {
    id: "h10-nationalism",
    grade: 10,
    board: "CBSE",
    subject: "Social Science",
    title: "Nationalism and the rise of mass politics",
    summary:
      "World War I, the Russian Revolution and the Depression pushed Europe towards fascist regimes.",
    keyPoints: [
      "Treaty of Versailles (1919) imposed heavy terms on Germany",
      "The Spartacist uprising in Germany and the Bolshevik Revolution in Russia",
      "Mussolini's March on Rome (1922) and Hitler's rise in the 1930s",
      "Fascist states used modern mass media and rallied people around the nation",
    ],
    related: ["h9-nationalism", "h8-nationalism"],
  },
  {
    id: "g8-resources",
    grade: 8,
    board: "CBSE",
    subject: "Social Science",
    title: "Resources and development",
    summary:
      "Resources are classified by origin, exhaustibility and ownership; development depends on resource use.",
    keyPoints: [
      "Renewable resources regenerate, non-renewable ones do not",
      "Potato farming is subsistence, sugarcane and wheat are commercial",
      "Soil erosion by wind and water degrades arable land",
      "Conservation is possible through rotation, terrace farming and afforestation",
    ],
    related: ["g9-resources"],
  },
  {
    id: "g9-resources",
    grade: 9,
    board: "CBSE",
    subject: "Social Science",
    title: "Natural resources and disasters",
    summary:
      "India's resources support development, but uneven distribution and disasters limit it.",
    keyPoints: [
      "Land, water, minerals and forests are the main resource categories",
      "Multipurpose river valley projects aim for irrigation, electricity and navigation",
      "India has ~4% of the world's freshwater resources for 16% of its population",
      "Disasters need preparedness, mitigation and response plans",
    ],
    related: ["g8-resources", "g10-globalisation"],
  },
  {
    id: "g10-globalisation",
    grade: 10,
    board: "CBSE",
    subject: "Social Science",
    title: "Globalisation and liberalisation (1991)",
    summary:
      "Liberalisation in 1991 opened India to foreign trade and investment.",
    keyPoints: [
      "The New Economic Policy removed import licensing and reduced tariffs",
      "Multinational corporations spread production across countries",
      "Foreign investment brings capital and technology but can displace local firms",
      "Globalisation also raises issues of food security and cultural change",
    ],
    related: ["g9-resources", "e10-development"],
  },
  {
    id: "e10-development",
    grade: 10,
    board: "CBSE",
    subject: "Social Science",
    title: "Development and income inequality",
    summary:
      "Different countries and groups within a country are at different stages of development.",
    keyPoints: [
      "A per capita income of about ₹21,000 (2011) was used as the poverty line",
      "HDI combines income, education and health measures",
      "Sustainable development meets present needs without compromising the future",
      "Gender and social barriers also shape development outcomes",
    ],
    related: ["g10-globalisation", "e12-macro"],
  },
  {
    id: "c10-polity",
    grade: 10,
    board: "CBSE",
    subject: "Social Science",
    title: "Power sharing and federalism",
    summary:
      "India's Constitution distributes power between the Union, the states and the local bodies.",
    keyPoints: [
      "Power sharing is the core of the federal arrangement",
      "Three-tier system: Union, State and Panchayati Raj / Municipality",
      "Reserved constituencies seat women and disadvantaged groups",
      "Community government in Nagaland shows a different approach to power sharing",
    ],
    related: ["c12-polity", "e10-development"],
  },
  {
    id: "c12-polity",
    grade: 12,
    board: "CBSE",
    subject: "Social Science",
    title: "The Constitution and contemporary politics",
    summary:
      "The Indian Constitution establishes institutions, rights and a system of democratic government.",
    keyPoints: [
      "The Constitution came into force on 26 January 1950",
      "Universal adult franchise and independent elections are its key features",
      "Judicial review keeps the Constitution supreme",
      "Pressure groups, movements and civil society influence policy",
    ],
    related: ["c10-polity", "e12-macro"],
  },
  {
    id: "e12-macro",
    grade: 12,
    board: "CBSE",
    subject: "Social Science",
    title: "Macroeconomics: national income and inflation",
    summary:
      "National income measures output; inflation is a sustained rise in the general price level.",
    keyPoints: [
      "GDP = value of all final goods and services produced in a year",
      "Inflation reduces purchasing power; the RBI uses monetary policy to control it",
      "Unemployment comes in several forms: structural, cyclical and disguised",
      "Public expenditure and taxation are tools of fiscal policy",
    ],
    related: ["e10-development", "c12-polity"],
  },
  {
    id: "en8-prose",
    grade: 8,
    board: "CBSE",
    subject: "English",
    title: "Prose: theme and structure",
    summary:
      "Prose analysis focuses on the central idea, the organisation of paragraphs and the writer's tone.",
    keyPoints: [
      "Identify the topic sentence that carries the paragraph's main claim",
      "Track how the writer shifts from claim to example to explanation",
      "Notice shifts in tone: narration, description, reflection",
      "Vocabulary in context reveals the writer's attitude",
    ],
    related: ["en10-grammar"],
  },
  {
    id: "en10-grammar",
    grade: 10,
    board: "CBSE",
    subject: "English",
    title: "Grammar and editing",
    summary:
      "Editing tasks test tense, subject-verb agreement, prepositions, articles and punctuation.",
    keyPoints: [
      "Match verb tense to the time reference in the clause",
      "Keep the subject and verb close to avoid misreading",
      "Use the correct preposition: 'interested in', 'good at', 'afraid of'",
      "Avoid unnecessary commas splitting a subject from its verb",
    ],
    related: ["en8-prose", "en12-writing"],
  },
  {
    id: "en12-writing",
    grade: 12,
    board: "CBSE",
    subject: "English",
    title: "Writing skills and formats",
    summary:
      "Formal writing needs a clear audience, structure and evidence: notice, letter, report or article.",
    keyPoints: [
      "Follow the required format: heading, salutation, body, conclusion",
      "Organise paragraphs logically and link ideas",
      "Keep the register formal for letters to officials and boards",
      "Proofread for grammar and punctuation before submitting",
    ],
    related: ["en10-grammar", "en8-prose"],
  },
];

export function topicsForGrade(grade: number, board: string): Topic[] {
  const normalized = board.trim().toUpperCase();
  const exact = TOPICS.filter(
    (topic) =>
      topic.grade === grade &&
      (normalized === "BOTH" || topic.board === normalized),
  );
  if (exact.length > 0 || normalized === "BOTH") return exact;
  // The catalogue is currently written around CBSE chapters; fall back to
  // those chapters so ICSE students still get a grade-appropriate starting
  // point instead of an empty list.
  return TOPICS.filter((topic) => topic.grade === grade && topic.board === "CBSE");
}

const TOPIC_STOP_WORDS = new Set([
  "what", "which", "when", "where", "why", "how", "should", "study", "learn",
  "explain", "teach", "tell", "about", "today", "please", "help", "with",
  "from", "that", "this", "have", "does", "into", "your", "their", "there",
  "these", "those", "will", "would", "could", "some", "more", "most", "very",
  "grade", "chapter", "topic", "question", "questions", "answer", "revision",
  "revise", "practice", "prepare", "preparation", "exam", "exams", "syllabus",
]);

export function findTopic(query: string, grade?: number): Topic | null {
  const q = query.toLowerCase();
  const queryWords = new Set(
    q
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !TOPIC_STOP_WORDS.has(word)),
  );
  if (queryWords.size === 0 && !TOPICS.some((topic) => q.includes(topic.title.toLowerCase()))) {
    return null;
  }

  const scored = TOPICS.map((topic) => {
    let score = 0;
    const titleWords = topic.title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !TOPIC_STOP_WORDS.has(word));
    for (const word of new Set(titleWords)) {
      if (queryWords.has(word)) score += 3;
    }
    if (q.includes(topic.title.toLowerCase())) score += 10;
    if (
      q.includes(topic.subject.toLowerCase()) &&
      queryWords.size > 0
    ) {
      score += 2;
    }
    if (score === 0) return { topic, score: 0 };
    if (grade && topic.grade === grade) score += 1;
    return { topic, score };
  })
    .filter((entry) => entry.score >= 3)
    .sort((a, b) => b.score - a.score);

  return scored.length ? scored[0].topic : null;
}

export function allTopicSummaries(): { grade: number; subject: string; title: string }[] {
  return TOPICS.map((t) => ({ grade: t.grade, subject: t.subject, title: t.title }));
}
