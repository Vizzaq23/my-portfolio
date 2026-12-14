export type ExperienceKind = "work" | "certification" | "education";

export type ExperienceItem = {
  id: string;
  kind: ExperienceKind;
  title: string;
  org: string;
  date: string;
  location?: string;
  summary: string;
  bullets?: { lead: string; detail: string }[];
  tags?: string[];
  link?: string;
  linkLabel?: string;
  verifyUrl?: string;
  verifyLabel?: string;
  showCredlyBadge?: boolean;
};

export const experience: ExperienceItem[] = [
  {
    id: "sentari",
    kind: "work",
    title: "Software Engineering Intern",
    org: "Sentari AI",
    date: "June 2025 – August 2025",
    location: "Remote",
    summary:
      "I worked on an analytics platform serving 500+ active users. I built React and Next.js features, REST APIs and data pipelines.",
    tags: ["Next.js", "TypeScript", "React", "Flask", "Supabase", "SQL", "REST APIs"],
    link: "https://withsentari.com/",
    linkLabel: "Company site",
  },
  {
    id: "fe-exam",
    kind: "certification",
    title: "Fundamentals of Engineering (FE) Exam",
    org: "NCEES",
    date: "April 2026",
    summary:
      "Passed the FE exam.",
    verifyUrl: "https://www.credly.com/badges/bab7b21d-e63a-4634-a44a-cfa8990246b3",
    verifyLabel: "Verify on Credly",
    showCredlyBadge: true,
  },
  {
    id: "bs-ce",
    kind: "education",
    title: "B.S. Computer Engineering",
    org: "Sacred Heart University",
    date: "May 2026",
    location: "Fairfield, CT",
    summary:
      "Graduated with a Mathematics minor and a 3.76 GPA.",
  },
];
