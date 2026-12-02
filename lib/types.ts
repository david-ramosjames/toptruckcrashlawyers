export type Attorney = {
  portraitSource?: string;
  portraitUrl?: string;
  slug: string;
  name: string;
  firm: string;
  firmSlug: string;
  city: string;
  state: string;
  stateCode: string;
  sourceUrl: string;
  sourceLabel: string;
  checkedAt: string;
  summary: string;
  website: string | null;
  phone: string | null;
  zip: string | null;
  verificationStatus: string;
};
export type Source = { label: string; url: string };
export type Article = {
  slug: string;
  title: string;
  description: string;
  sections: { heading: string; body: string }[];
  sources: Source[];
  state?: string;
  stateCode?: string;
  rows?: { label: string; value: string | number }[];
  columns?: string[];
  unit?: string;
  year?: string | number;
  csv?: string;
};
export type FAQ = {
  slug: string;
  question: string;
  answer: string;
  category: string;
  sources: Source[];
};
export type Editorial = {
  guides: Article[];
  laws: Article[];
  faqs: FAQ[];
  research: Article[];
};
export type Ranking = {
  attorney_slug: string;
  state_code: string;
  score: number;
  reviewed_at: string;
  explanation: string;
};
