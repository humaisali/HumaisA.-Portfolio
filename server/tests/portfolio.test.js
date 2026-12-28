import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultPortfolio,groupSkills,hydratePortfolio,validateSection,publicPortfolio,previousDefaultProjects} from '../shared/portfolio.js';
import {initializePortfolio} from '../initializePortfolio.js';
import {portfolioReply} from '../portfolioChat.js';
import PortfolioContent from '../models/PortfolioContent.js';
import Message from '../models/Message.js';
process.env.NODE_ENV='test';
process.env.ADMIN_USERNAME='test-admin';process.env.ADMIN_PASSWORD='test-password';process.env.JWT_SECRET='isolated-test-key-not-production';
const {app}=await import('../index.js');
app.locals.databaseReady=()=>true; // Database operations below use in-memory fixtures.
let document={data:structuredClone(defaultPortfolio),revision:0};
PortfolioContent.findById=()=>({lean:async()=>structuredClone(document)});
PortfolioContent.findOneAndUpdate = (filter, update) => ({
  lean: async () => {
    if (filter.revision !== document.revision) return null;
    for (const [path, value] of Object.entries(update.$set)) document.data[path.slice(5)] = structuredClone(value);
    document.revision += update.$inc.revision;
    return structuredClone(document);
  },
});
const messages=[];
Message.prototype.save=async function(){messages.push(this.toObject());return this;};
Message.find=()=>({sort:async()=>messages});
const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.on('listening',resolve));
const base=`http://127.0.0.1:${server.address().port}/api`;
let token='';
async function call(method,path,body,auth=false){const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:response.status,data:await response.json()};}
test.after(()=>server.close());
test('defaults validate and empty sections stay empty',()=>{for(const [key,value] of Object.entries(defaultPortfolio))assert.deepEqual(validateSection(key,value),value);assert.deepEqual(validateSection('projects',[]),[]);});
test('reject duplicate slugs, unsafe URLs, bad nested types, and unknown sections',()=>{const projects=structuredClone(defaultPortfolio.projects);projects[1].slug=projects[0].slug;assert.throws(()=>validateSection('projects',projects));projects[1].slug='valid-slug';const existing=projects.find(project=>project.slug==='ai-career-coach');existing.caseStudy.gallery[0].src='javascript:alert(1)';assert.throws(()=>validateSection('projects',projects), /gallery.*src/);assert.throws(()=>validateSection('site',{...defaultPortfolio.site,visibility:[]}));assert.throws(()=>validateSection('__proto__',{}));});
test('authentication protects content and inbox',async()=>{assert.equal((await call('GET','/portfolio/admin')).status,401);assert.equal((await call('GET','/messages')).status,401);assert.equal((await call('POST','/auth/login',{})).status,401);const login=await call('POST','/auth/login',{username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD});assert.equal(login.status,200);token=login.data.token;assert.equal((await call('GET','/auth/verify',undefined,true)).status,200);});
test('older dashboards can log in and verify a session without the /api prefix', async () => {
 const response = await fetch(new URL('/auth/login', base), {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD }),
 });
 assert.equal(response.status, 200);
 const { token } = await response.json();
 const verify = await fetch(new URL('/auth/verify', base), { headers: { Authorization: `Bearer ${token}` } });
 assert.equal(verify.status, 200);
 assert.equal((await verify.json()).username, process.env.ADMIN_USERNAME);
});
test('saving nested case studies reaches public data and hides drafts',async()=>{const projects=structuredClone(defaultPortfolio.projects);projects[0].caseStudy.problem='Saved case study from the admin';projects[1].published=false;const result=await call('PUT','/portfolio/projects',{revision:0,value:projects},true);assert.equal(result.status,200);const publicResult=await call('GET','/portfolio');assert.equal(publicResult.data.data.projects[0].caseStudy.problem,projects[0].caseStudy.problem);assert.equal(publicResult.data.data.projects.length,projects.length-1);assert.equal((await call('GET','/portfolio/admin',undefined,true)).data.data.projects.length,projects.length);assert.deepEqual(publicPortfolio(hydratePortfolio(document.data)),publicResult.data.data);});
test('stale saves cannot overwrite content',async()=>{const result=await call('PUT','/portfolio/projects',{revision:0,value:[]},true);assert.equal(result.status,409);assert.equal(document.data.projects.length,defaultPortfolio.projects.length);});

test('the project refresh imports once and preserves concurrent edits, drafts, and deleted projects', async t => {
  const [oldFeatured, deleted] = structuredClone(previousDefaultProjects);
  const gitMentor = defaultPortfolio.projects.find(project => project.slug === 'gitmentor');
  const draft = { ...gitMentor, slug: 'gitmentor-draft', published: false, featured: false };
  const saved = { data: { projects: [oldFeatured, draft] }, revision: 4 };
  t.mock.method(PortfolioContent, 'findById', () => ({ lean: async () => structuredClone(saved) }));
  const update = t.mock.method(PortfolioContent, 'updateOne', async (filter, changes) => {
    assert.equal(filter.revision, saved.revision);
    if (saved.revision === 4) {
      saved.data.projects[0].description = 'Concurrent portfolio edit';
      saved.revision++;
      return { matchedCount: 0 };
    }
    saved.data.projects = changes.$set['data.projects'];
    saved.recentProjectsImported = changes.$set.recentProjectsImported;
    saved.revision += changes.$inc.revision;
    return { matchedCount: 1 };
  });

  await initializePortfolio();
  assert.equal(update.mock.callCount(), 2);
  assert.equal(saved.revision, 6);
  assert.equal(saved.data.projects[0].featured, true);
  assert.equal(saved.data.projects.find(project => project.slug === oldFeatured.slug).description, 'Concurrent portfolio edit');
  assert.equal(saved.data.projects.find(project => project.slug === oldFeatured.slug).featured, false);
  assert.deepEqual(saved.data.projects.at(-1), draft);
  assert.ok(!saved.data.projects.some(project => project.slug === deleted.slug || project.slug === gitMentor.slug));

  saved.data.projects.shift();
  await initializePortfolio();
  assert.equal(update.mock.callCount(), 2);
});
test('legacy skills are grouped in first-seen category order and keep their original skill order', () => {
  const oldSkills = [
    { name: 'Node', category: 'Backend', level: 80 },
    { name: 'React', category: 'Frontend', level: 90 },
    { name: 'Express', category: 'Backend', level: 70 },
  ];
  const data = hydratePortfolio({ skills: oldSkills });
  assert.deepEqual(data.skills, oldSkills);
  assert.deepEqual(data.skillCategories, ['Backend', 'Frontend']);
  assert.deepEqual(groupSkills(data.skills, data.skillCategories)[0].skills.map(skill => skill.name), ['Node', 'Express']);
});
test('grouped saves persist category and skill order together, including categories without skills', async () => {
  const categories = [
    { name: 'Infrastructure', skills: [] },
    { name: 'Backend', skills: [{ name: 'Express', level: 75 }, { name: 'Node', level: 85 }] },
    { name: 'Frontend', skills: [{ name: 'React', level: 90 }] },
  ];
  const revision = document.revision;
  const save = list => call('PUT', '/portfolio/skills', { revision, value: { categories: list } }, true);
  assert.equal((await save([...categories, { name: 'backend ', skills: [] }])).status, 400);
  assert.equal(document.revision, revision);
  assert.equal((await save(categories)).status, 200);
  assert.equal((await save([...categories].reverse())).status, 409);
  assert.deepEqual(document.data.skillCategories, ['Infrastructure', 'Backend', 'Frontend']);
  const published = (await call('GET', '/portfolio')).data.data;
  const admin = (await call('GET', '/portfolio/admin', undefined, true)).data.data;
  for (const data of [published, admin]) {
    const grouped = groupSkills(data.skills, data.skillCategories);
    assert.deepEqual(grouped.map(group => group.name), document.data.skillCategories);
    assert.deepEqual(grouped[0].skills, []);
    assert.deepEqual(grouped[1].skills.map(skill => skill.name), ['Express', 'Node']);
  }
  assert.deepEqual((await call('GET', '/skills')).data, document.data.skills);
});
test('contact submissions reach the protected inbox',async()=>{assert.equal((await call('POST','/messages',{name:'Test',email:'bad',subject:'Test',message:'Hello'})).status,400);const payload={name:'Test visitor',email:'test@example.com',subject:'Test inquiry',message:'Please tell me about your work.'};assert.equal((await call('POST','/messages',payload)).status,201);assert.equal((await call('GET','/messages',undefined,true)).data[0].message,payload.message);});
test('credential rotation invalidates existing sessions',async()=>{process.env.ADMIN_PASSWORD='changed-test-password';assert.equal((await call('GET','/auth/verify',undefined,true)).status,401);});

test('older content receives new defaults without restoring removed items', () => {
 const old = { projects: [], site: { brand: 'Existing brand', visibility: { about: false } } };
 const data = hydratePortfolio(old);
 assert.deepEqual(data.projects, []);
 assert.equal(data.site.brand, 'Existing brand');
 assert.equal(data.site.visibility.about, false);
 assert.deepEqual(data.site.navigation, defaultPortfolio.site.navigation);
});

test('certificate verification links use the same URL validation as media', () => {
 const certificates = structuredClone(defaultPortfolio.certifications);
 certificates[0].ctaLink = 'javascript:alert(1)';
 assert.throws(() => validateSection('certifications', certificates), /ctaLink/);
});

test('chat can answer from current published content when Gemini is unavailable', async () => {
 const key = process.env.GEMINI_API_KEY;
 delete process.env.GEMINI_API_KEY;
 try {
  const data = structuredClone(defaultPortfolio);
  data.projects[0].title = 'Private draft';
  data.projects[0].published = false;
  data.projects[1].title = 'Current published project';
  const reply = await portfolioReply([{ role:'user', content:'What projects are available?' }], publicPortfolio(data));
  assert.match(reply, /Current published project/);
  assert.doesNotMatch(reply, /Private draft/);
 } finally {
  if (key !== undefined) process.env.GEMINI_API_KEY = key;
 }
});
