/** Portfolio facts transcribed from the user-provided resume. */
export interface Experience {
  company: string;
  shortName: string;
  role: string;
  period: string;
  startYear: string;
  current: boolean;
  context?: string;
  /** An earlier title held at the same company, before a promotion. */
  earlierRole?: { role: string; period: string };
  highlights: string[];
  technologies: string[];
}

export interface SkillGroup {
  category: string;
  skills: string[];
}

export interface SelectedWork {
  id: string;
  title: string;
  category: string;
  company: string;
  description: string;
  technologies: string[];
}

export const profile = {
  name: 'Phanuwit Kittirong',
  firstName: 'Phanuwit',
  initials: 'PK',
  title: 'Engineering Manager',
  experience: '6+ years',
  email: 'big.phanuwit@gmail.com',
  phone: '084-268-3954',
  phoneHref: 'tel:+66842683954',
  linkedIn: 'https://www.linkedin.com/in/phanuwit13',
  resume: '/Phanuwit-Kittirong-Resume.pdf',
  summary:
    'Engineering Manager with 6+ years of hands-on experience in React, TypeScript, and Next.js. I combine technical leadership with people development, from guiding architecture and project delivery to mentoring engineers through career growth plans, and I teach web development as a Full-Stack Instructor.',
  about:
    'I turn complex requirements into thoughtful web experiences and help the engineers who build them grow. My work spans e-commerce, enterprise platforms, and back-office systems, with a focus on dependable architecture, steady delivery, and close collaboration. Alongside engineering, I mentor students as a Full-Stack Development Instructor at WeStride.',
} as const;

export const experiences: Experience[] = [
  {
    company: '7solutions Company Limited',
    shortName: '7solutions',
    role: 'Engineering Manager',
    period: 'Jun 2026 — Present',
    startYear: '2024',
    current: true,
    context:
      'Enterprise e-commerce for ticketing and insurance, Property Management Systems, and back-office systems for dating and event apps.',
    earlierRole: { role: 'Senior Front-End Web Developer', period: 'Jul 2024 — Jun 2026' },
    highlights: [
      'Serve as technical advisor and oversee project execution, managing resources to foster a collaborative team.',
      'Mentor engineers through tailored IDPs and career paths, and conduct performance and salary appraisals.',
      'As Senior Front-End Web Developer, led scalable front-end architecture from scratch with React, TypeScript, and Next.js, backed by Jest unit testing.',
    ],
    technologies: ['React', 'TypeScript', 'Next.js', 'Jest'],
  },
  {
    company: 'WeStride (Thailand)',
    shortName: 'WeStride',
    role: 'Full-Stack Development Instructor',
    period: 'May 2022 — Present',
    startYear: '2022',
    current: true,
    highlights: [
      'Mentor students in HTML, CSS, JavaScript, and React development.',
      'Help students build functional portfolios and develop a strong understanding of web development best practices.',
    ],
    technologies: ['HTML', 'CSS', 'JavaScript', 'React'],
  },
  {
    company: 'Big C Supercenter Public Company Limited',
    shortName: 'Big C',
    role: 'Senior Software Engineer',
    period: 'Aug 2023 — Jul 2024',
    startYear: '2023',
    current: false,
    context:
      'B2B medical representative CRM, branch campaign management, and retail planogram compliance.',
    highlights: [
      'Architected scalable applications using Next.js, React, TypeScript, and Spring Boot.',
      'Led code reviews to uphold standards and manage technical debt.',
      'Mentored junior developers and supported their onboarding.',
    ],
    technologies: ['Next.js', 'React', 'TypeScript', 'Spring Boot'],
  },
  {
    company: 'HarmonyX Solution Co., Ltd.',
    shortName: 'HarmonyX',
    role: 'Front-End Developer',
    period: 'Oct 2022 — Aug 2023',
    startYear: '2022',
    current: false,
    context:
      'Custom enterprise e-commerce and CMS solutions for brands including IT City and Jim Thompson.',
    highlights: [
      'Built responsive components for complex data rendering.',
      'Partnered with design and backend teams on API integration and application performance.',
      'Delivered core functionality that improved the customer experience.',
    ],
    technologies: [],
  },
  {
    company: 'Chomchobgroup Co., Ltd.',
    shortName: 'Chomchob',
    role: 'Front-End Developer',
    period: 'Apr 2021 — Oct 2022',
    startYear: '2021',
    current: false,
    context:
      'Web shopping, NFT ticket sales, crypto exchange platforms, and point redemption systems.',
    highlights: [
      'Developed end-to-end React interfaces for active consumer platforms and smooth, secure transaction flows.',
    ],
    technologies: ['React'],
  },
];

export const skillGroups: SkillGroup[] = [
  {
    category: 'Frontend',
    skills: [
      'React', 'Next.js', 'Vue.js', 'Nuxt.js', 'Svelte', 'Angular',
      'TypeScript', 'JavaScript', 'Tailwind CSS',
    ],
  },
  {
    category: 'State & Data',
    skills: ['Zustand', 'Redux Toolkit', 'TanStack Router', 'TanStack Query', 'TanStack Form'],
  },
  {
    category: 'Backend & APIs',
    skills: ['Node.js', 'Nest.js', 'Express.js', 'ElysiaJS', 'Go'],
  },
  {
    category: 'Database & ORM',
    skills: ['PostgreSQL', 'MySQL', 'Prisma', 'Drizzle'],
  },
  {
    category: 'Architecture & Tools',
    skills: ['Hexagonal Architecture', 'Docker', 'Git', 'Zod', 'Jest'],
  },
  {
    category: 'Leadership & People',
    skills: ['Mentoring & Coaching', 'Career Pathing (IDPs)', 'Performance Reviews', 'Resource Planning'],
  },
];

/** These are areas of professional work, not invented standalone projects. */
export const selectedWork: SelectedWork[] = [
  {
    id: 'enterprise-commerce',
    title: 'Enterprise commerce',
    category: 'Commerce & Operations',
    company: '7solutions',
    description:
      'Scalable frontend architecture for ticketing and insurance e-commerce, property management, and back-office products.',
    technologies: ['React', 'TypeScript', 'Next.js', 'Jest'],
  },
  {
    id: 'retail-platforms',
    title: 'Tools for modern retail',
    category: 'Enterprise Platforms',
    company: 'Big C Supercenter',
    description:
      'Enterprise applications spanning medical representative CRM, branch campaigns, and retail planogram compliance.',
    technologies: ['Next.js', 'React', 'TypeScript', 'Spring Boot'],
  },
  {
    id: 'brand-experiences',
    title: 'Digital brand experiences',
    category: 'E-commerce & CMS',
    company: 'HarmonyX Solution',
    description:
      'Custom e-commerce platforms and CMS solutions for brands including IT City and Jim Thompson.',
    technologies: [],
  },
  {
    id: 'consumer-platforms',
    title: 'Everyday digital transactions',
    category: 'Consumer Platforms',
    company: 'Chomchobgroup',
    description:
      'Interactive React interfaces for shopping, point redemption, NFT ticketing, and crypto exchange experiences.',
    technologies: ['React'],
  },
];

export const education = {
  degree: 'Bachelor of Computer Engineering',
  institution: 'Rajamangala University of Technology Isan',
  period: 'May 2017 — Mar 2021',
  gpa: '3.7',
  distinction: 'Second Class Honors',
  focus: ['OOP', 'Machine Learning', 'Computer Vision', 'Data Structures', 'Web Programming'],
  award: 'First Runner-up, Rajamangala Engineering Academic Competition',
  awardDescription: 'IoT applications for engineers',
} as const;
