export type Values = Record<string, string | string[]>;
export type Field = {
  name: string; label: string; kind: 'text' | 'area' | 'radio' | 'checks' | 'photo' | 'contact';
  options?: string[]; hint?: string; required?: string; askKyle?: boolean; full?: boolean; autoComplete?: string;
};
export type Step = { title: string; intro?: string; fields: Field[] };
export type FormDef = { key: string; subject: string; steps: Step[] };
export const ASK = 'Ask Kyle';
export const CONTACT = ['Instagram', 'Text', 'Email'];
const contact: Field = { name: 'contact', label: 'How should Kyle reach you?', kind: 'contact', options: CONTACT, required: 'Pick how Kyle should reach you.' };
const location: Field = { name: 'location', label: 'Your town', kind: 'text', hint: 'For example, Southern Pines.', required: 'Add your town so Kyle knows where you are.', autoComplete: 'address-level2' };

export const REPAIR: FormDef = {
  key: 'repair', subject: 'Repair request',
  steps: [{
    title: 'Tell Kyle about it', fields: [
      { name: 'service', label: 'What does it need?', kind: 'checks', options: ['Regripping', 'Reshafting', 'Loft and lie adjustment', 'Putter loft and lie', 'Custom paint fill', 'Swing weight adjustment', 'Not sure'], required: 'Pick at least one. Not sure is fine.' },
      { name: 'club', label: 'Which club or clubs?', kind: 'text', hint: 'Brand, model and how many.', required: 'Tell Kyle which club it is.', full: true },
      { name: 'problem', label: 'What is going on with it?', kind: 'area', hint: 'What you see, feel or want changed.', required: 'Describe the problem in a sentence or two.', full: true },
      { name: 'photo', label: 'Photo (optional)', kind: 'photo', hint: 'Preview only. It stays on this device, so attach it when you message Kyle.', full: true },
      contact, location,
    ],
  }],
};
export const BUILD: FormDef = {
  key: 'build', subject: 'Custom build request',
  steps: [
    { title: 'The club', fields: [
      { name: 'club', label: 'Club type', kind: 'radio', options: ['Driver', 'Fairway wood', 'Hybrid', 'Iron set', 'Single iron', 'Wedge', 'Putter'], required: 'Pick a club type.' },
      { name: 'hand', label: 'Handedness', kind: 'radio', options: ['Right', 'Left'], required: 'Pick right or left handed.' },
      { name: 'head', label: 'Current head', kind: 'text', hint: 'Brand, model and loft if you know it.', required: 'Add the head, or choose Ask Kyle.', askKyle: true, full: true },
    ] },
    { title: 'The specs', intro: 'Fill in what you know. Ask Kyle covers the rest.', fields: [
      { name: 'shaft', label: 'Shaft', kind: 'text', askKyle: true }, { name: 'flex', label: 'Flex', kind: 'radio', options: ['Ladies', 'Senior', 'Regular', 'Stiff', 'X-Stiff', ASK] },
      { name: 'length', label: 'Length', kind: 'text', hint: 'In inches, or over or under standard.', askKyle: true }, { name: 'lie', label: 'Lie', kind: 'text', hint: 'Degrees, or upright or flat.', askKyle: true },
      { name: 'grip', label: 'Grip', kind: 'text', askKyle: true }, { name: 'ferrule', label: 'Ferrule', kind: 'text', askKyle: true },
    ] },
    { title: 'You and your game', fields: [
      { name: 'goals', label: 'What do you want from this club?', kind: 'area', hint: 'Ball flight, feel, looks, or what bugs you about the one you have.', required: 'Give Kyle one goal to work from.', full: true },
      { name: 'budget', label: 'Budget', kind: 'text', hint: 'A number or a range.', askKyle: true, full: true },
      contact, location,
    ] },
  ],
};
export const str = (v: Values, k: string) => { const x = v[k]; return Array.isArray(x) ? x.join(', ') : (x ?? '').trim(); };

export function validate(step: Step, v: Values): Record<string, string> {
  const e: Record<string, string> = {};
  for (const f of step.fields) {
    if (f.required && !str(v, f.name)) e[f.name] = f.required;
    if (f.kind === 'contact' && str(v, 'contact')) {
      const how = str(v, 'contact'), d = str(v, 'detail');
      if (!d) e.detail = { Instagram: 'Add your Instagram handle.', Text: 'Add your phone number.', Email: 'Add your email address.' }[how]!;
      else if (how === 'Email' && !/^\S+@\S+\.\S{2,}$/.test(d)) e.detail = 'That email looks incomplete. Check for the @ and the ending.';
      else if (how === 'Text' && d.replace(/\D/g, '').length < 10) e.detail = 'Use a 10 digit phone number.';
      else if (how === 'Instagram' && !/^@?[\w.]{1,30}$/.test(d)) e.detail = 'Use a handle like @yourname, with no spaces.';
    }
  }
  return e;
}
export function rows(def: FormDef, v: Values, photo: string | null) {
  return def.steps.flatMap((s, i) => s.fields.map(f => ({
    step: i, label: f.kind === 'contact' ? 'Contact' : f.label.replace(/ \(optional\)|\?$/g, ''),
    value: f.kind === 'photo' ? (photo ? `${photo} (attach it yourself)` : 'None') : f.kind === 'contact' ? `${str(v, 'contact')}: ${str(v, 'detail')}` : str(v, f.name) || 'Not given',
  })));
}
// Flags are about missing information only. The site never judges whether parts fit.
export function flags(def: FormDef, v: Values) {
  if (def.key !== 'build') return [];
  const open = def.steps.flatMap(s => s.fields).filter(f => ['head', 'shaft', 'flex', 'length', 'lie', 'grip', 'ferrule', 'budget'].includes(f.name) && ['', ASK].includes(str(v, f.name))).map(f => f.label.toLowerCase());
  const out = ['Compatibility has not been checked. Kyle needs to confirm tip size, hosel fit and parts.'];
  if (open.length) out.unshift(`Still open for Kyle: ${open.join(', ')}.`);
  return out;
}
export const asText = (def: FormDef, v: Values, photo: string | null) =>
  [`${def.subject} for VarVarLinks Golf Co.`, '', ...rows(def, v, photo).map(r => `${r.label}: ${r.value}`), ...(flags(def, v).length ? ['', 'For builder review:', ...flags(def, v).map(f => `- ${f}`)] : [])].join('\n');
