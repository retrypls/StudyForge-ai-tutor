export type Selectivity = "high" | "medium" | "broad";

export interface University {
  id: string;
  name: string;
  country: string;
  city: string;
  type: "Public" | "Private" | "Research university";
  fields: string[];
  entranceTests: string[];
  englishTest: string;
  applicationWindow: string;
  intakes: string[];
  costBand: string;
  scholarships: string;
  documents: string[];
  notes: string;
  selectivity: Selectivity;
}

const DEFAULTS: Record<
  string,
  {
    fields: string[];
    entranceTests: string[];
    englishTest: string;
    applicationWindow: string;
    intakes: string[];
    costBand: string;
    scholarships: string;
    documents: string[];
    type: University["type"];
    notes: string;
  }
> = {
  USA: {
    fields: ["Engineering", "Computer Science", "Business", "Medicine", "Arts and Humanities", "Sciences"],
    entranceTests: ["SAT / ACT", "GRE for postgraduate"],
    englishTest: "TOEFL iBT or IELTS",
    applicationWindow: "August to January",
    intakes: ["August", "January"],
    costBand: "High — plan for private school loans",
    scholarships: "Merit scholarships and need-based aid are common",
    documents: ["Passport", "Academic transcripts", "SAT or ACT scores", "Recommendations and essays"],
    type: "Research university",
    notes: "Undergraduate applications are holistic — activities and essays count as much as marks.",
  },
  Canada: {
    fields: ["Engineering", "Computer Science", "Business", "Health Sciences", "Arts", "Environmental Studies"],
    entranceTests: ["SAT / ACT (some colleges)"],
    englishTest: "IELTS or TOEFL",
    applicationWindow: "September to January",
    intakes: ["September", "January", "May"],
    costBand: "Medium to high, varies by province",
    scholarships: "Entrance scholarships and provincial awards",
    documents: ["Passport", "Academic transcripts", "Proof of English proficiency", "Study permit"],
    type: "Public",
    notes: "Provincial student visa rules and post-study work options are worth comparing early.",
  },
  UK: {
    fields: ["Engineering", "Economics", "Law", "Medicine", "Design", "Sciences"],
    entranceTests: [],
    englishTest: "IELTS typically 6.5–7.5",
    applicationWindow: "September to January via UCAS",
    intakes: ["September", "January"],
    costBand: "Medium to high for international tuition",
    scholarships: "Chevening, Clarendon and university scholarships",
    documents: ["Passport", "Academic certificates", "English test result", "Personal statement and reference"],
    type: "Research university",
    notes: "Courses are three years in most subjects; foundation years are common for gaps.",
  },
  Australia: {
    fields: ["Engineering", "Computer Science", "Health Sciences", "Business", "Environmental Science", "Humanities"],
    entranceTests: ["IELTS / PTE for most courses"],
    englishTest: "IELTS 6.0+ typically",
    applicationWindow: "August to December",
    intakes: ["February", "July", "November"],
    costBand: "Medium to high",
    scholarships: "Destination Australia and university international scholarships",
    documents: ["Passport", "Academic certificates", "English test result", "Genuine student evidence"],
    type: "Public",
    notes: "Student visa requires evidence of funds, English and genuine student intent.",
  },
  Germany: {
    fields: ["Engineering", "Computer Science", "Business", "Natural Sciences", "Humanities", "Design"],
    entranceTests: ["GRE for some postgraduate programmes"],
    englishTest: "IELTS or TOEFL, or a German certificate",
    applicationWindow: "June to January",
    intakes: ["October", "April"],
    costBand: "Low to medium — many public universities charge little tuition",
    scholarships: "DAAD and state scholarships",
    documents: ["Passport", "School certificates", "Language certificate", "Blocked account or scholarship proof"],
    type: "Public",
    notes: "Bachelor and master programmes are often taught in English; blocked courses need German.",
  },
  Ireland: {
    fields: ["Technology", "Business", "Pharmacy", "Engineering", "Health Sciences", "Humanities"],
    entranceTests: [],
    englishTest: "IELTS required for most programmes",
    applicationWindow: "Rolling applications",
    intakes: ["September", "February"],
    costBand: "Medium to high",
    scholarships: "Government and university scholarships",
    documents: ["Passport", "Academic certificates", "English test result", "CAS or offer letter"],
    type: "Public",
    notes: "English-language programmes make Ireland a common first choice after the UK.",
  },
  Singapore: {
    fields: ["Computer Science", "Business", "Engineering", "Law", "Sciences", "Hospitality"],
    entranceTests: ["SAT / A-levels for undergraduate"],
    englishTest: "IELTS or TOEFL",
    applicationWindow: "November to February",
    intakes: ["August", "January"],
    costBand: "High",
    scholarships: "Government scholarships and corporate grants",
    documents: ["Passport", "Academic certificates", "English test result", "Student pass approval"],
    type: "Public",
    notes: "Intakes are competitive and applications close early.",
  },
  Japan: {
    fields: ["Engineering", "Information Technology", "Business", "Design", "Sciences", "Humanities"],
    entranceTests: ["Entrance exam or standardised international admissions"],
    englishTest: "IELTS / TOEFL for English-taught programmes",
    applicationWindow: "August to November",
    intakes: ["April", "September"],
    costBand: "Medium",
    scholarships: "MEXT and university scholarships for international students",
    documents: ["Passport", "Academic certificates", "English test result", "Certificate of student eligibility"],
    type: "Public",
    notes: "English-taught programmes are growing; the visa requires a school certification.",
  },
  Netherlands: {
    fields: ["Business", "Engineering", "Design", "Social Sciences", "Life Sciences", "Humanities"],
    entranceTests: [],
    englishTest: "IELTS 6.5+ typically",
    applicationWindow: "October to March",
    intakes: ["September", "February"],
    costBand: "Medium to high",
    scholarships: "Orange Tulip and university bursaries",
    documents: ["Passport", "Academic certificates", "English test result", "Indemnity or funding proof"],
    type: "Public",
    notes: "The Netherlands Education Support Office advises on financing and housing.",
  },
  "New Zealand": {
    fields: ["Agriculture", "Engineering", "Health Sciences", "Business", "Environmental Science", "Arts"],
    entranceTests: ["Undergraduate entry requirements vary"],
    englishTest: "IELTS / TOEFL",
    applicationWindow: "August to December",
    intakes: ["February", "July"],
    costBand: "Medium",
    scholarships: "New Zealand Government scholarships and university awards",
    documents: ["Passport", "Academic certificates", "English test result", "Acceptance and accommodation details"],
    type: "Public",
    notes: "Studying in New Zealand for a degree often leads to a residence pathway.",
  },
};

const NAMES: Record<string, [string, string][]> = {
  USA: [
    ["Massachusetts Institute of Technology", "Cambridge"],
    ["Stanford University", "Stanford"],
    ["Carnegie Mellon University", "Pittsburgh"],
    ["University of California, Berkeley", "Berkeley"],
    ["Georgia Institute of Technology", "Atlanta"],
    ["University of Illinois Urbana-Champaign", "Urbana"],
    ["University of Michigan, Ann Arbor", "Ann Arbor"],
    ["University of Washington", "Seattle"],
    ["University of California, Los Angeles", "Los Angeles"],
    ["Cornell University", "Ithaca"],
  ],
  Canada: [
    ["University of Toronto", "Toronto"],
    ["University of British Columbia", "Vancouver"],
    ["McGill University", "Montreal"],
    ["University of Waterloo", "Waterloo"],
    ["University of Alberta", "Edmonton"],
    ["University of Calgary", "Calgary"],
    ["Queen's University", "Kingston"],
    ["Dalhousie University", "Halifax"],
    ["University of Manitoba", "Winnipeg"],
    ["Simon Fraser University", "Burnaby"],
  ],
  UK: [
    ["University of Oxford", "Oxford"],
    ["University of Cambridge", "Cambridge"],
    ["Imperial College London", "London"],
    ["University College London", "London"],
    ["University of Edinburgh", "Edinburgh"],
    ["University of Manchester", "Manchester"],
    ["University of Bristol", "Bristol"],
    ["University of Warwick", "Coventry"],
    ["University of Glasgow", "Glasgow"],
    ["Durham University", "Durham"],
  ],
  Australia: [
    ["University of Melbourne", "Melbourne"],
    ["University of Sydney", "Sydney"],
    ["Australian National University", "Canberra"],
    ["University of Queensland", "Brisbane"],
    ["Monash University", "Melbourne"],
    ["University of New South Wales", "Sydney"],
    ["University of Adelaide", "Adelaide"],
    ["University of Western Australia", "Perth"],
    ["Deakin University", "Melbourne"],
    ["RMIT University", "Melbourne"],
  ],
  Germany: [
    ["Technical University of Munich", "Munich"],
    ["RWTH Aachen University", "Aachen"],
    ["University of Heidelberg", "Heidelberg"],
    ["Humboldt University of Berlin", "Berlin"],
    ["University of Freiburg", "Freiburg"],
    ["University of Cologne", "Cologne"],
    ["University of Hamburg", "Hamburg"],
    ["TU Berlin", "Berlin"],
    ["University of Göttingen", "Gottingen"],
    ["University of Stuttgart", "Stuttgart"],
  ],
  Ireland: [
    ["Trinity College Dublin", "Dublin"],
    ["University College Dublin", "Dublin"],
    ["University College Cork", "Cork"],
    ["National University of Ireland, Galway", "Galway"],
    ["Dublin City University", "Dublin"],
    ["University of Limerick", "Limerick"],
    ["Maynooth University", "Maynooth"],
    ["University of Galway", "Galway"],
    ["Technological University Dublin", "Dublin"],
    ["Queen's University Belfast", "Belfast"],
  ],
  Singapore: [
    ["National University of Singapore", "Singapore"],
    ["Nanyang Technological University", "Singapore"],
    ["Singapore Management University", "Singapore"],
    ["Singapore University of Technology and Design", "Singapore"],
    ["Singapore University of Social Sciences", "Singapore"],
    ["Temasek Polytechnic", "Singapore"],
    ["Nanyang Polytechnic", "Singapore"],
    ["Singapore Polytechnic", "Singapore"],
    ["Republic Polytechnic", "Singapore"],
    ["University of the Arts Singapore", "Singapore"],
  ],
  Japan: [
    ["University of Tokyo", "Tokyo"],
    ["Kyoto University", "Kyoto"],
    ["Tohoku University", "Sendai"],
    ["Osaka University", "Osaka"],
    ["Nagoya University", "Nagoya"],
    ["Hokkaido University", "Sapporo"],
    ["Keio University", "Tokyo"],
    ["Waseda University", "Tokyo"],
    ["Tokyo Institute of Technology", "Tokyo"],
    ["Kobe University", "Kobe"],
  ],
  Netherlands: [
    ["University of Amsterdam", "Amsterdam"],
    ["Erasmus University Rotterdam", "Rotterdam"],
    ["TU Delft", "Delft"],
    ["Leiden University", "Leiden"],
    ["Utrecht University", "Utrecht"],
    ["Radboud University", "Nijmegen"],
    ["University of Groningen", "Groningen"],
    ["Maastricht University", "Maastricht"],
    ["Tilburg University", "Tilburg"],
    ["Wageningen University", "Wageningen"],
  ],
  "New Zealand": [
    ["University of Auckland", "Auckland"],
    ["University of Otago", "Dunedin"],
    ["Victoria University of Wellington", "Wellington"],
    ["University of Canterbury", "Christchurch"],
    ["Massey University", "Palmerston North"],
    ["University of Waikato", "Hamilton"],
    ["Lincoln University", "Lincoln"],
    ["University of Southern Queensland", "Toowoomba"],
    ["Auckland University of Technology", "Auckland"],
    ["WelTec Te Pukenga", "Wellington"],
  ],
};

export const COUNTRIES = Object.keys(NAMES);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const UNIVERSITIES: University[] = COUNTRIES.flatMap((country) => {
  const defaults = DEFAULTS[country];
  return NAMES[country].map(([name, city], index) => ({
    id: slugify(`${country}-${name}-${index}`),
    name,
    country,
    city,
    type: defaults.type,
    fields: defaults.fields,
    entranceTests: defaults.entranceTests,
    englishTest: defaults.englishTest,
    applicationWindow: defaults.applicationWindow,
    intakes: defaults.intakes,
    costBand: defaults.costBand,
    scholarships: defaults.scholarships,
    documents: defaults.documents,
    notes: defaults.notes,
    selectivity: index < 3 ? "high" : index < 6 ? "medium" : "broad",
  }));
});

export function searchUniversities(query: string, country?: string) {
  const q = query.trim().toLowerCase();
  return UNIVERSITIES.filter((university) => {
    if (country && country !== "All" && university.country !== country) return false;
    if (!q) return true;
    return (
      university.name.toLowerCase().includes(q) ||
      university.city.toLowerCase().includes(q) ||
      university.country.toLowerCase().includes(q) ||
      university.fields.some((field) => field.toLowerCase().includes(q))
    );
  });
}

export function getUniversityById(id: string): University | undefined {
  return UNIVERSITIES.find((university) => university.id === id);
}

export function scoreBand(averageScore: number): Selectivity {
  return averageScore >= 85 ? "high" : averageScore >= 68 ? "medium" : "broad";
}

export interface UniversityFit {
  level: "match" | "stretch" | "backup";
  label: string;
  detail: string;
}

export function universityFit(
  university: University,
  averageScore: number,
): UniversityFit {
  const band = scoreBand(averageScore);
  const order: Record<Selectivity, number> = { high: 2, medium: 1, broad: 0 };
  const score = Math.round(averageScore);
  if (university.selectivity === band) {
    return {
      level: "match",
      label: "Fits your current score",
      detail: `Your ${score}% average lines up with this ${university.selectivity === "high" ? "highly selective" : university.selectivity === "medium" ? "selective" : "welcoming"} university.`,
    };
  }
  if (order[university.selectivity] > order[band]) {
    return {
      level: "stretch",
      label: "Stretch choice",
      detail: `This is a more competitive option for your ${score}% average. Keep raising your score and treat it as a target.`,
    };
  }
  return {
    level: "backup",
    label: "Solid backup",
    detail: `This is comfortably within reach at your ${score}% average, so it makes a good safety choice.`,
  };
}

const SUBJECT_FIELDS: Record<string, string[]> = {
  Mathematics: ["engineering", "computer science", "sciences", "economics", "business", "technology"],
  Physics: ["engineering", "computer science", "sciences", "natural sciences", "technology"],
  Chemistry: ["sciences", "natural sciences", "medicine", "health sciences", "pharmacy", "life sciences"],
  Biology: ["medicine", "health sciences", "life sciences", "sciences", "pharmacy", "agriculture", "environmental"],
  Science: ["sciences", "engineering", "medicine", "health sciences", "natural sciences", "technology", "environmental"],
  "Environmental Studies": ["environmental", "life sciences", "agriculture", "sciences"],
  "Computer Science": ["computer science", "information technology", "technology", "engineering", "design"],
  English: ["humanities", "arts", "law", "social sciences"],
  Hindi: ["humanities", "arts"],
  History: ["humanities", "arts", "law", "social sciences"],
  Geography: ["social sciences", "environmental", "humanities", "agriculture"],
  Civics: ["law", "social sciences", "humanities"],
  Economics: ["economics", "business", "social sciences"],
  "Business Studies": ["business", "economics", "hospitality"],
  Accountancy: ["business", "economics"],
  "Social Science": ["social sciences", "humanities", "law", "economics", "business"],
  "General Knowledge": [],
};

function fieldMatches(field: string, keywords: string[]): boolean {
  const lower = field.toLowerCase();
  return keywords.some(
    (keyword) => lower.includes(keyword) || keyword.includes(lower),
  );
}

function matchedFields(university: University, subjects: string[]): string[] {
  const keywords = subjects.flatMap((subject) => SUBJECT_FIELDS[subject] ?? []);
  if (keywords.length === 0) return [];
  return university.fields.filter((field) => fieldMatches(field, keywords));
}

export interface UniversitySuggestion {
  university: University;
  reason: string;
  matchedFields: string[];
}

export interface UniversityGuidance {
  band: Selectivity;
  averageScore: number;
  headline: string;
  suggestions: UniversitySuggestion[];
}

/**
 * Recommends universities that fit the student's average worksheet score,
 * preferring programmes that line up with the subjects they have practised.
 */
export function suggestUniversities(
  averageScore: number,
  subjects: string[] = [],
  limit = 6,
): UniversityGuidance {
  const band: Selectivity = scoreBand(averageScore);

  const byCountry = new Map<string, University[]>();
  for (const university of UNIVERSITIES) {
    if (university.selectivity !== band) continue;
    const list = byCountry.get(university.country) ?? [];
    list.push(university);
    byCountry.set(university.country, list);
  }

  for (const list of byCountry.values()) {
    list.sort(
      (a, b) =>
        matchedFields(b, subjects).length - matchedFields(a, subjects).length,
    );
  }

  const picked: University[] = [];
  let round = 0;
  while (picked.length < limit) {
    let added = false;
    for (const list of byCountry.values()) {
      const university = list[round];
      if (!university) continue;
      picked.push(university);
      added = true;
      if (picked.length >= limit) break;
    }
    if (!added) break;
    round += 1;
  }

  const bandLabel =
    band === "high"
      ? "highly selective"
      : band === "medium"
        ? "selective"
        : "welcoming";

  const suggestions = picked.map((university) => {
    const matched = matchedFields(university, subjects);
    const reason =
      matched.length > 0 && subjects.length > 0
        ? `Strong in ${matched.slice(0, 2).join(" and ")} — matches your recent ${subjects.slice(0, 2).join(" and ")} work.`
        : `A ${bandLabel} option that fits your ${Math.round(averageScore)}% average.`;
    return { university, reason, matchedFields: matched };
  });

  const headline =
    band === "high"
      ? `Your ${Math.round(averageScore)}% average puts highly selective universities within reach.`
      : band === "medium"
        ? `With a ${Math.round(averageScore)}% average, selective universities are a realistic target.`
        : `Your ${Math.round(averageScore)}% average is still growing. These universities are a good fit while you build it up.`;

  return { band, averageScore: Math.round(averageScore), headline, suggestions };
}
