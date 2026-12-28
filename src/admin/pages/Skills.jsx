import { useEffect, useState } from 'react';
import { groupSkills } from '../../../server/shared/portfolio.js';

let nextEditorId = 0;

function withEditorId(item) {
  return { ...item, editorId: nextEditorId++ };
}

export function createSkillsDraft(data) {
  return groupSkills(data.skills, data.skillCategories).map(({ name, skills }) =>
    withEditorId({ name, skills: skills.map(withEditorId) })
  );
}

function reordered(items, index, offset) {
  const ordered = [...items];
  const [item] = ordered.splice(index, 1);
  ordered.splice(index + offset, 0, item);
  return ordered;
}

function OrderButtons({ label, index, length, onMove }) {
  return (
    <>
      <button type="button" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => onMove(-1)}>Move up</button>
      <button type="button" aria-label={`Move ${label} down`} disabled={index === length - 1} onClick={() => onMove(1)}>Move down</button>
    </>
  );
}

export default function SkillsFields({ categories, onChange }) {
  const [fieldToFocus, setFieldToFocus] = useState(null);
  const categoryName = (category, index) => category.name.trim() || `New category ${index + 1}`;

  useEffect(() => {
    if (fieldToFocus) document.getElementById(fieldToFocus)?.focus();
  }, [fieldToFocus]);

  function updateCategory(index, changes) {
    onChange(categories.map((category, position) => position === index ? { ...category, ...changes } : category));
  }

  function moveSkill(skill, source, destination) {
    onChange(categories.map((category, index) => {
      if (index === source) return { ...category, skills: category.skills.filter(item => item.editorId !== skill.editorId) };
      if (category.editorId === destination) return { ...category, skills: [...category.skills, skill] };
      return category;
    }));
  }

  return (
    <>
      <button type="button" className="mb-5" onClick={() => {
        const category = withEditorId({ name: '', skills: [] });
        onChange([...categories, category]);
        setFieldToFocus(`skill-category-${category.editorId}`);
      }}>
        Add category
      </button>
      {categories.map((category, categoryIndex) => {
        const name = categoryName(category, categoryIndex);
        const id = `skill-category-${category.editorId}`;
        return (
          <fieldset className="content-group" key={category.editorId}>
            <legend className="break-words">{name} ({category.skills.length})</legend>
            <div className="content-field max-w-sm">
              <label htmlFor={id}>Category name</label>
              <input id={id} required value={category.name} onChange={event => updateCategory(categoryIndex, { name: event.target.value })} />
            </div>
            <div className="content-actions">
              <OrderButtons label={`category ${name}`} index={categoryIndex} length={categories.length}
                onMove={offset => onChange(reordered(categories, categoryIndex, offset))} />
              {category.skills.length === 0 && (
                <button type="button" onClick={() => onChange(categories.filter(item => item.editorId !== category.editorId))}>Remove category</button>
              )}
            </div>
            {category.skills.map((skill, skillIndex) => {
              const fieldId = `skill-${skill.editorId}`;
              const skillName = skill.name.trim() || `skill ${skillIndex + 1}`;
              function updateSkill(changes) {
                updateCategory(categoryIndex, {
                  skills: category.skills.map(item => item.editorId === skill.editorId ? { ...item, ...changes } : item),
                });
              }

              return (
                <div className="content-item" key={skill.editorId}>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)]">
                    <div className="content-field">
                      <label htmlFor={`${fieldId}-name`}>Skill name</label>
                      <input id={`${fieldId}-name`} required value={skill.name} onChange={event => updateSkill({ name: event.target.value })} />
                    </div>
                    <div className="content-field">
                      <label htmlFor={`${fieldId}-level`}>Level (%)</label>
                      <input id={`${fieldId}-level`} type="number" min={0} max={100} step="any" required value={skill.level}
                        onChange={event => updateSkill({ level: event.target.value === '' ? '' : event.target.valueAsNumber })} />
                    </div>
                    <div className="content-field">
                      <label htmlFor={`${fieldId}-category`}>Category</label>
                      <select id={`${fieldId}-category`} value={category.editorId}
                        onChange={event => moveSkill(skill, categoryIndex, Number(event.target.value))}>
                        {categories.map((option, index) => (
                          <option key={option.editorId} value={option.editorId}>{categoryName(option, index)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="content-actions">
                    <OrderButtons label={`${skillName} in ${name}`} index={skillIndex} length={category.skills.length}
                      onMove={offset => updateCategory(categoryIndex, { skills: reordered(category.skills, skillIndex, offset) })} />
                    <button type="button" aria-label={`Remove ${skillName} from ${name}`} onClick={() => updateCategory(categoryIndex, {
                      skills: category.skills.filter(item => item.editorId !== skill.editorId),
                    })}>Remove skill</button>
                  </div>
                </div>
              );
            })}
            <button type="button" aria-label={`Add skill to ${name}`} onClick={() => {
              const skill = withEditorId({ name: '', level: 80 });
              updateCategory(categoryIndex, { skills: [...category.skills, skill] });
              setFieldToFocus(`skill-${skill.editorId}-name`);
            }}>Add skill</button>
          </fieldset>
        );
      })}
    </>
  );
}
