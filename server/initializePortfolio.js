import mongoose from 'mongoose';
import PortfolioContent from './models/PortfolioContent.js';
import { defaultPortfolio, hydratePortfolio } from '../shared/portfolio.js';

const normalize = value => value.trim().toLowerCase();
const projectSlug = title => normalize(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function mergeRows(defaults, rows, key) {
  const merged = rows.map(row => ({
    ...defaults.find(item => normalize(item[key]) === normalize(row[key])),
    ...row,
  }));
  const existing = new Set(rows.map(row => normalize(row[key])));
  return [...merged, ...defaults.filter(item => !existing.has(normalize(item[key])))];
}

function migrateProjects(rows) {
  const defaults = defaultPortfolio.projects;
  const availableSlugs = new Set(defaults.map(project => project.slug));
  return mergeRows(defaults, rows, 'title').map((project, index) => {
    if (project.slug) return project;
    const base = projectSlug(project.title) || `project-${index + 1}`;
    let slug = base;
    for (let suffix = 2; availableSlugs.has(slug); suffix++) slug = `${base}-${suffix}`;
    availableSlugs.add(slug);
    return {
      ...project,
      slug,
      overview: project.description,
      published: true,
      caseStudy: { isPlaceholder: true },
    };
  });
}

export async function initializePortfolio() {
  if (await PortfolioContent.exists({ _id: 'main' })) return;

  const data = structuredClone(defaultPortfolio);
  const db = mongoose.connection.db;
  const collections = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name));
  const legacy = [
    ['personalInfo', 'personalinfos', 'name'],
    ['skills', 'skills', 'name'],
    ['experience', 'experiences', 'role'],
    ['projects', 'projects', 'title'],
  ];
  for (const [section, collection, key] of legacy) {
    if (!collections.has(collection)) continue;
    const rows = (await db.collection(collection).find({}, {
      projection: { _id: 0, __v: 0, createdAt: 0, updatedAt: 0, order: 0 },
    }).sort({ order: 1, _id: 1 }).toArray()).filter(row => typeof row[key] === 'string' && row[key].trim());
    if (!rows.length) continue;

    if (section === 'personalInfo') {
      data.personalInfo = { ...data.personalInfo, ...rows[0] };
      continue;
    }
    data[section] = section === 'projects' ? migrateProjects(rows) : mergeRows(data[section], rows, key);
  }

  await PortfolioContent.updateOne(
    { _id: 'main' },
    { $setOnInsert: { data: hydratePortfolio(data), revision: 0 } },
    { upsert: true, writeConcern: { w: 'majority' } },
  );
}
