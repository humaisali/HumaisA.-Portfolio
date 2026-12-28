import { useEffect, useState } from 'react';
import { blank, defaultPortfolio, sectionDescriptions, sectionLabels, validateSection, validateSkillGroups } from '../../../server/shared/portfolio.js';
import { api } from '../api';
import { announceSave } from '../../context/PortfolioContext';
import SkillsFields, { createSkillsDraft } from './Skills';

const singular = {
  certifications: 'certificate', education: 'qualification', experience: 'role',
  personalInfo: 'profile', projects: 'project', stats: 'statistic',
};
const label = key => key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());

function newItem(template, items) {
  const item = blank(template);
  if (Object.hasOwn(item, 'id')) item.id = Math.max(0, ...items.map(row => row.id)) + 1;
  if (Object.hasOwn(item, 'caseStudy')) item.caseStudy.isPlaceholder = true;
  return item;
}

function Field({ name, value, template, onChange, path, root = false }) {
  if (Array.isArray(template)) {
    const itemName = singular[name] || name.replace(/s$/, '');
    function move(index, offset) {
      const next = [...value];
      next.splice(index + offset, 0, ...next.splice(index, 1));
      onChange(next);
    }
    return (
      <fieldset className="content-group">
        <legend>{label(name)} ({value.length})</legend>
        {value.map((item, i) => (
          <details key={i} className="content-item" open={typeof item !== 'object'}>
            <summary>{item.title || item.name || item.role || item.degree || item.label || item.caption || item.phase || (typeof item === 'string' && item) || `${label(itemName)} ${i + 1}`}</summary>
            <div className="content-actions">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)}>Move up</button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)}>Move down</button>
              <button type="button" onClick={() => onChange(value.filter((_, index) => index !== i))}>Remove</button>
            </div>
            <Field name={`${itemName} ${i + 1}`} path={`${path}-${i}`} value={item} template={template[0]}
              onChange={next => onChange(value.map((old, index) => index === i ? next : old))} root />
          </details>
        ))}
        <button className="content-add" type="button" onClick={() => onChange([...value, newItem(template[0], value)])}>Add {itemName}</button>
      </fieldset>
    );
  }
  if (template && typeof template === 'object') {
    const fields = <div className="content-fields">{Object.entries(template).filter(([key]) => key !== 'id').map(([key, sample]) => (
      <Field key={key} name={key} path={`${path}-${key}`} template={sample} value={value[key] ?? blank(sample)}
        onChange={next => onChange({ ...value, [key]: next })} />
    ))}</div>;
    return root ? fields : <fieldset className="content-group"><legend>{label(name)}</legend>{fields}</fieldset>;
  }
  const id = `field-${path}`;
  if (typeof template === 'boolean') {
    return <label className="content-check" htmlFor={id}><input id={id} type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} />{label(name)}</label>;
  }
  const multiline = /bio|description|overview|problem|solution|lessons|detail|greeting|intro|paragraphs|^content$/i.test(name);
  return (
    <div className="content-field">
      <label htmlFor={id}>{label(name)}</label>
      {multiline ? <textarea id={id} rows={4} value={value} onChange={e => onChange(e.target.value)} /> :
        <input id={id} type={typeof template === 'number' ? 'number' : 'text'} value={value}
          onChange={e => onChange(typeof template === 'number' ? Number(e.target.value) : e.target.value)} />}
    </div>
  );
}

export default function ContentEditor({ section }) {
  const isSkills = section === 'skills';
  const [draft, setDraft] = useState(null);
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    setBusy(true);
    setError('');
    try {
      const result = await api.getPortfolio();
      setDraft(isSkills ? createSkillsDraft(result.data) : result.data[section]);
      setRevision(result.revision);
      setDirty(false);
      setMessage('');
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { load(); }, [section]);
  useEffect(() => {
    if (!dirty) return;
    const prevent = event => { event.preventDefault(); event.returnValue = ''; };
    const guard = event => {
      const link = event.target.closest('a');
      if (link && link.target !== '_blank' && !window.confirm('Discard your unsaved changes?')) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', prevent);
    document.addEventListener('click', guard, true);
    return () => {
      window.removeEventListener('beforeunload', prevent);
      document.removeEventListener('click', guard, true);
    };
  }, [dirty]);

  async function save(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      let value;
      if (isSkills) {
        const categories = draft.map(({ name, skills }) => ({
          name, skills: skills.map(({ name, level }) => ({ name, level })),
        }));
        validateSkillGroups(categories);
        value = { categories };
      } else {
        value = validateSection(section, draft);
      }
      setBusy(true);
      const result = await api.saveSection(section, value, revision);
      setRevision(result.revision);
      setDraft(isSkills ? createSkillsDraft(result.data) : result.data[section]);
      setDirty(false);
      setMessage('Saved to MongoDB.');
      announceSave();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function updateDraft(next) {
    setDraft(next);
    setDirty(true);
    setMessage('');
  }

  return (
    <div className="content-editor">
      <h1>{sectionLabels[section]}</h1>
      <p>{sectionDescriptions[section]}</p>
      {error && <p role="alert" className="content-error">{error}</p>}
      {message && <p role="status" className="content-success">{message}</p>}
      {draft === null ? <button type="button" onClick={load} disabled={busy}>{busy ? 'Loading content…' : 'Retry loading'}</button> :
        <form onSubmit={save}>
          <div className="content-toolbar">
            <button type="submit" disabled={busy || !dirty}>{busy ? 'Working…' : 'Save changes'}</button>
            <button type="button" disabled={busy} onClick={() => {
              if (!dirty || window.confirm('Discard your unsaved draft and reload?')) load();
            }}>Reload saved content</button>
            <a href={section === 'projects' ? '/projects' : '/'} target="_blank" rel="noreferrer">View portfolio ↗</a>
            <span>{dirty ? 'Unsaved changes' : 'Up to date'}</span>
          </div>
          <fieldset disabled={busy}>
            {isSkills ? <SkillsFields categories={draft} onChange={updateDraft} /> :
              <Field name={section} root path={section} value={draft} template={defaultPortfolio[section]} onChange={updateDraft} />}
          </fieldset>
        </form>}
    </div>
  );
}
