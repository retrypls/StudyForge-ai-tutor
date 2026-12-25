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
