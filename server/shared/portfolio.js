import { personalInfo, projects, skills, experience, certifications, stats } from './defaultContent.js';
import { projectCaseStudies, sampleDevelopmentProcess, sampleGallery } from './projectCaseStudies.js';
import { recentProjects } from './recentProjects.js';

export const previousDefaultProjects = projects.map(project => ({
  ...project,
  imageAlt: '',
  published: true,
  caseStudy: {
    ...projectCaseStudies[project.slug],
    process: sampleDevelopmentProcess,
    gallery: sampleGallery.map(item => ({ src: '', alt: '', ...item })),
  },
}));
const projectTemplate = previousDefaultProjects[0];
const newDefaultProjects = recentProjects.map(project => ({
  ...project,
  published: true,
  caseStudy: blank(projectTemplate.caseStudy),
}));
const previouslyFeatured = new Set(previousDefaultProjects.filter(project => project.featured).map(project => project.slug));

export function addRecentProjects(savedProjects) {
  const savedSlugs = new Set(savedProjects.map(project => project.slug));
  const normalizeLink = value => typeof value === 'string' ? value.trim().replace(/\/+$/, '').toLowerCase() : '';
  const savedLinks = new Set(savedProjects.map(project => normalizeLink(project.github)));
  const missing = newDefaultProjects.filter(project =>
    !savedSlugs.has(project.slug) && !savedLinks.has(normalizeLink(project.github)),
  );
  return [
    ...missing,
    ...savedProjects.map(project => previouslyFeatured.has(project.slug) ? { ...project, featured: false } : project),
  ];
}

export const defaultPortfolio = {
  personalInfo: { ...personalInfo, aboutText: [''], heroBio: 'Software Engineering student at UET Mardan with a passion for merging AI with modern web applications. I build fast, intelligent, and beautiful digital products at SkyTech Developers.', headline: 'AI Engineer & Developer', photo: '/Humais Ali.png', resume: '/Humais-Resume.pdf', age: '22 Years', phone: '+923469901771', nationality: 'Pakistani', languages: 'English, Urdu, Pashto', availability: 'Available for Remote Roles', timezone: 'UTC+5', instagram: 'https://www.instagram.com/localhost.5173/', discord: 'https://discord.com/users/humais_ali' },
  projects: addRecentProjects(previousDefaultProjects),
  skills, experience, certifications, stats,
  education: [ {year:'2023 - Present',degree:'BSc | Computer Software Engineering',school:'University of Engineering and Technology, Mardan'}, {year:'2021 - 2023',degree:'FSc | Pre Engineering',school:'Islamia College Peshawar'}, {year:'2019 - 2021',degree:'Matriculation in Science',school:'IQRA Hoti School & College, Mardan'} ],
  site: {
    brand:'Engineer.Humais', watermark:'HUMAIS', seoTitle:'Humais Ali | Full Stack Dev | AI Engineer', seoDescription:personalInfo.bio,
    footerBio:'Full Stack Developer & AI Engineer dedicated to building intelligent, high-performance web experiences.',
    contactIntro:"I'm open to internships, freelance projects, collaborations, and interesting conversations about AI and web development.",
    loaderCaption:'Building AI-powered web experiences',
    collectionTitle:'Ideas turned into working products.', collectionDescription:'Explore my deep learning experiments, computer vision games, AI applications, and web development projects.',
    visibility:{stats:false,about:true,skills:true,experience:true,certifications:true,projects:true,contact:true,particles:true,chatbot:true},
    chatbotTitle:"Humais's AI", chatbotGreeting:"Hey! I'm Humais's portfolio assistant. Ask me about skills, projects, experience, or how to get in touch!",
    headings:{about:'About Me',skills:'Tech Stack',experience:'Experience',certifications:'Certifications',projects:'Featured Projects',contact:'Get In Touch'},
    sectionCaptions: { about: 'Who I am', skills: 'What I use', experience: 'My journey', certifications: 'My achievements' },
    navigation: { home: 'Home', about: 'About', skills: 'Skills', experience: 'Experience', projects: 'Projects', contact: 'Contact', hire: 'Hire Me' },
    callsToAction: { projects: 'View Projects', allProjects: 'View all projects', resume: 'Download CV', contact: 'Get in touch', sendMessage: 'Send Message' },
    aboutLabels: { profile: 'Personal Info', education: 'Education' },
    featuredIntro: 'Explore my recent work in deep learning, interactive computer vision, and AI-powered applications.',
    contactTitle: "Let's create something amazing",
    footerHeadings: { quickLinks: 'Quick Links', resources: 'Resources' },
    socialPreviewImage: '/og-image.png',
  }
};
export const contentTemplate = { ...defaultPortfolio, projects: [projectTemplate] };

export const sectionLabels = { personalInfo:'Personal & hero',site:'Site settings',projects:'Projects & case studies',skills:'Skills',experience:'Experience',education:'Education',certifications:'Certifications',stats:'Statistics' };
export const sectionPaths = { personalInfo:'personal', site:'site', projects:'projects', skills:'skills', experience:'experience', education:'education', certifications:'certifications', stats:'stats' };
export const sectionDescriptions = {
  personalInfo: 'Hero, About, social links, contact details and résumé.',
  site: 'Navigation, section headings and visibility, calls to action, footer, loading screen, chatbot and page metadata.',
  projects: 'Featured cards, the project collection and individual case studies. Publish a project to make it public.',
  skills: 'Create categories, then order the categories and the skills within them. Empty categories stay in the dashboard until they have skills.',
  experience: 'Roles, organizations, dates and technologies in the Experience timeline.',
  education: 'Schools, qualifications and dates in the About section.',
  certifications: 'Certificate cards, issuers, previews and verification links.',
  stats: 'Counters on the home page. Turn on Statistics in Site settings to show them.',
};
// One template drives both the nested admin forms and server-side shape validation.
export function blank(template) {
  if(Array.isArray(template)) return [];
  if(template && typeof template==='object') return Object.fromEntries(Object.entries(template).map(([key,value])=>[key,blank(value)]));
  return typeof template==='boolean'?false:typeof template==='number'?0:'';
}
export function validateSection(section, value) {
  if(!Object.hasOwn(defaultPortfolio,section)) throw new Error('Unknown content section');
  const template = contentTemplate[section];
  function check(input, sample, path) {
    if(Array.isArray(sample)) {
      if(!Array.isArray(input)||input.length>200) throw new Error(`${path}: expected a list of at most 200 items`);
      return input.map((item,index)=>check(item,sample[0],`${path}.${index+1}`));
    }
    if(sample && typeof sample==='object') {
      if(!input || typeof input!=='object' || Array.isArray(input)) throw new Error(`${path}: expected fields`);
      return Object.fromEntries(Object.entries(sample).map(([key,child])=>[key,check(input[key],child,`${path}.${key}`)]));
    }
    const key = path.split('.').at(-1);
    if (key === 'imageAlt' && input === undefined) return sample;
    if(typeof input!==typeof sample || (typeof input==='number'&&!Number.isFinite(input))) throw new Error(`${path}: invalid value`);
    if(typeof input==='string') {
      if(input.length>20000) throw new Error(`${path}: text is too long`);
      if(typeof sample==='string' && /^(github|linkedin|leetcode|whatsapp|instagram|discord|live|image|photo|src|logoUrl|pdfUrl|ctaLink|socialPreviewImage|url|href)$/.test(key) && input && !isAssetUrl(input)) throw new Error(`${path}: use an HTTP(S) URL or a path starting with /`);
    }
    return input;
  }
  const result=check(value,template,section);
  if(section==='projects') {
    const slugs=new Set();
    for(const p of result) {
      if(!p.title.trim()||!p.category.trim()||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)) throw new Error('Each project needs a title, category, and lowercase hyphenated slug');
      if(slugs.has(p.slug)) throw new Error('Project slugs must be unique');
      slugs.add(p.slug);
    }
  }
  if(section==='skills'&&result.some(s=>s.level<0||s.level>100)) throw new Error('Skill levels must be between 0 and 100');
  if(section==='personalInfo'&&!result.name.trim()) throw new Error('Name is required');
  if(section==='personalInfo'&&result.resume&&!isAssetUrl(result.resume)) throw new Error('Resume needs an HTTP(S) URL or a path starting with /');
  if(section==='experience'&&result.some(item=>item.color&&!/^#[a-f0-9]{6}$/i.test(item.color))) throw new Error('Experience colors must be six-digit hex values, such as #0A84FF');
  if(section==='certifications'&&new Set(result.map(item=>item.id)).size!==result.length) throw new Error('Certification IDs must be unique');
  if(section==='stats'&&result.some(item=>!Number.isSafeInteger(item.value)||item.value<0)) throw new Error('Statistic values must be nonnegative whole numbers');
  return result;
}

function isAssetUrl(value) {
  if (!/^(https?:\/\/[^/\s]+|\/(?!\/))[^\r\n\\]*$/i.test(value)) return false;
  try {
    const url = new URL(value, 'https://example.com');
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function groupSkills(skills, categoryOrder = []) {
  const groups = new Map();
  function getGroup(category) {
    const name = category.trim() || 'Uncategorized';
    const key = name.toLowerCase();
    if (!groups.has(key)) groups.set(key, { name, skills: [] });
    return groups.get(key);
  }
  categoryOrder.forEach(getGroup);
  for (const skill of skills) getGroup(skill.category).skills.push(skill);
  return [...groups.values()];
}

export function validateSkillGroups(groups) {
  if (!Array.isArray(groups) || groups.length > 200) {
    throw new Error('Enter a list of at most 200 skill categories');
  }

  const names = new Map();
  const skills = [];
  for (const group of groups) {
    const name = typeof group?.name === 'string' ? group.name.trim() : '';
    if (!name || name.length > 20000) throw new Error('Each category needs a name of at most 20,000 characters');
    if (names.has(name.toLowerCase())) throw new Error(`Category already exists: ${name}`);
    if (!Array.isArray(group.skills)) throw new Error(`Enter a list of skills for ${name}`);
    names.set(name.toLowerCase(), name);
    for (const skill of group.skills) {
      const skillName = typeof skill?.name === 'string' ? skill.name.trim() : '';
      if (!skillName) throw new Error(`Each skill in ${name} needs a name`);
      skills.push({ name: skillName, level: skill.level, category: name });
    }
  }

  return {
    skills: validateSection('skills', skills),
    skillCategories: [...names.values()],
  };
}

// Fill fields added in later releases without overwriting existing values or empty lists.
export function hydratePortfolio(data) {
  function hydrate(value, sample, fallback) {
    if (Array.isArray(sample)) {
      if (!Array.isArray(value)) return structuredClone(fallback);
      return value.map(item => hydrate(item, sample[0], blank(sample[0])));
    }
    if (sample && typeof sample === 'object') {
      return Object.fromEntries(Object.entries(sample).map(([key, child]) => [
        key, hydrate(value?.[key], child, fallback[key]),
      ]));
    }
    return typeof value === typeof sample ? value : fallback;
  }
  const portfolio = hydrate(data, contentTemplate, defaultPortfolio);
  const categoryOrder = Array.isArray(data?.skillCategories)
    ? data.skillCategories.filter(category => typeof category === 'string')
    : [];
  portfolio.skillCategories = groupSkills(portfolio.skills, categoryOrder).map(group => group.name);
  return portfolio;
}

export function publicPortfolio(data) {
  return { ...data, projects: data.projects.filter(project => project.published) };
}
