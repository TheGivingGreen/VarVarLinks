'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { itemLabel, type CatalogItem } from '@/lib/catalog-types';
import { ASK, asText, BUILD, type Field, flags, REPAIR, rows, str, validate, type Values } from '@/lib/forms';
import { HANDLE, INSTAGRAM } from '@/lib/site';
import { Arrow } from './Arrow';

type Photo = { url: string; name: string };
export function Inquiry({ kind, item }: { kind: 'repair' | 'build'; item?: CatalogItem | null }) {
  const def = kind === 'build' ? BUILD : REPAIR;
  const last = def.steps.length, store = `vvl-${def.key}`;
  const raw = Number(useSearchParams().get('step') ?? 1) - 1;
  const [v, setV] = useState<Values>({});
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('');
  const [picked, setPicked] = useState<string | null>(null);
  const head = useRef<HTMLHeadingElement>(null), moved = useRef(false), box = useRef<HTMLTextAreaElement>(null);

  // Drafts live in this tab only, so leaving for the catalog and coming back keeps every answer
  useEffect(() => {
    let d: Values = {};
    try { d = JSON.parse(sessionStorage.getItem(store) ?? '{}'); } catch { /* blocked storage: start empty */ }
    if (item) { d = { ...d, [item.category.toLowerCase().slice(0, -1)]: itemLabel(item) }; setPicked(itemLabel(item)); }
    setV(d); setReady(true);
  }, [item, store]);
  useEffect(() => { if (ready) try { sessionStorage.setItem(store, JSON.stringify(v)); } catch { /* fine */ } }, [v, ready, store]);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  // The furthest step whose earlier answers are complete. A deep link cannot skip past it.
  const firstBad = def.steps.findIndex(s => Object.keys(validate(s, v)).length > 0);
  const step = Math.min(Math.max(0, Number.isFinite(raw) ? Math.floor(raw) : 0), firstBad < 0 ? last : firstBad);
  useEffect(() => { setCopied(''); if (moved.current) { head.current?.focus({ preventScroll: true }); head.current?.scrollIntoView({ block: 'start' }); } }, [step]);

  const to = (n: number) => { moved.current = true; setErrors({}); const u = new URL(location.href); u.searchParams.set('step', String(n + 1)); u.searchParams.delete('item'); history.pushState(null, '', u); };
  const set = (k: string, x: string | string[]) => { setV(p => ({ ...p, [k]: x })); setErrors(({ [k]: _, ...rest }) => rest); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = validate(def.steps[step], v); setErrors(bad);
    const first = Object.keys(bad)[0];
    if (!first) return to(step + 1);
    document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };
  if (!ready) return <div className="form-wait" aria-busy="true" />;

  const err = (k: string) => errors[k] ? <p className="error" id={`${k}-e`}>{errors[k]}</p> : null;
  const aria = (k: string, hint?: string) => ({ 'aria-invalid': errors[k] ? true : undefined, 'aria-describedby': [hint && `${k}-h`, errors[k] && `${k}-e`].filter(Boolean).join(' ') || undefined });
  const field = (f: Field) => {
    const val = str(v, f.name), hint = f.hint && <p className="hint" id={`${f.name}-h`}>{f.hint}</p>;
    if (f.kind === 'text' || f.kind === 'area') {
      const asked = val === ASK, p = { id: f.name, name: f.name, value: asked ? '' : (v[f.name] as string) ?? '', placeholder: asked ? 'Kyle will help with this' : undefined, disabled: asked, autoComplete: f.autoComplete ?? 'off', required: !!f.required, ...aria(f.name, f.hint) };
      return (
        <div key={f.name} className={f.full ? 'field full' : 'field'}>
          <label htmlFor={f.name}>{f.label}</label>{hint}
          {f.kind === 'area' ? <textarea rows={4} {...p} onChange={e => set(f.name, e.target.value)} /> : <input type="text" {...p} onChange={e => set(f.name, e.target.value)} />}
          {f.askKyle && <label className="ask"><input type="checkbox" checked={asked} onChange={e => set(f.name, e.target.checked ? ASK : '')} />Ask Kyle<span className="sr"> about {f.label.toLowerCase()}</span></label>}
          {err(f.name)}
        </div>
      );
    }
    if (f.kind === 'photo') return (
      <div key={f.name} className="field full">
        <label htmlFor="photo">{f.label}</label>{hint}
        <input id="photo" name="photo" type="file" accept="image/*" {...aria('photo', f.hint)} onChange={e => {
          const x = e.target.files?.[0];
          if (x && !x.type.startsWith('image/')) { setPhoto(null); setErrors(p => ({ ...p, photo: 'That file is not an image.' })); e.target.value = ''; return; }
          setErrors(({ photo: _, ...r }) => r); setPhoto(x ? { url: URL.createObjectURL(x), name: x.name } : null);
        }} />{err('photo')}
        {photo && <div className="photo"><img src={photo.url} alt={`Preview of ${photo.name}`} /><div><p>{photo.name}</p><button type="button" className="link" onClick={() => { setPhoto(null); (document.getElementById('photo') as HTMLInputElement).value = ''; }}>Remove photo</button></div></div>}
      </div>
    );
    const many = f.kind === 'checks', list = (v[f.name] as string[]) ?? [];
    return (
      <fieldset key={f.name} className="field full" {...(errors[f.name] ? { 'aria-describedby': `${f.name}-e` } : {})}>
        <legend>{f.label}</legend>{hint}
        <div className="chips">{f.options!.map(o => (
          <label key={o} className="chip"><input type={many ? 'checkbox' : 'radio'} name={f.name} value={o} checked={many ? list.includes(o) : val === o}
            onChange={e => { set(f.name, many ? (e.target.checked ? [...list, o] : list.filter(x => x !== o)) : o); if (f.kind === 'contact') setErrors(({ detail: _, ...r }) => r); }} /><span>{o}</span></label>
        ))}</div>{err(f.name)}
        {f.kind === 'contact' && val && <div className="field detail">
          <label htmlFor="detail">{{ Instagram: 'Instagram handle', Text: 'Phone number', Email: 'Email address' }[val]}</label>
          <input id="detail" name="detail" type={val === 'Text' ? 'tel' : 'text'} inputMode={val === 'Email' ? 'email' : undefined} autoComplete={val === 'Text' ? 'tel' : val === 'Email' ? 'email' : 'off'} value={(v.detail as string) ?? ''} onChange={e => set('detail', e.target.value)} {...aria('detail')} />{err('detail')}
        </div>}
      </fieldset>
    );
  };

  if (step === last) {
    const text = asText(def, v, photo?.name ?? null), notes = flags(def, v);
    const copy = async () => {
      try { await navigator.clipboard.writeText(text); setCopied('ok'); } catch { setCopied('fail'); setTimeout(() => { box.current?.focus(); box.current?.select(); }); }
    };
    return (
      <div className="review">
        <h2 ref={head} tabIndex={-1}>Check it, copy it, send it</h2>
        <p className="notice"><strong>Nothing has been sent yet.</strong> Copy this request and paste it into a message to {HANDLE} on Instagram.{kind === 'repair' && ' Attach your photo there too.'}</p>
        <dl>{rows(def, v, photo?.name ?? null).filter(r => kind === 'repair' || r.label !== 'Photo').map(r => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd><button className="link" onClick={() => to(r.step)}>Edit<span className="sr"> {r.label}</span></button></div>)}</dl>
        {photo && <div className="photo"><img src={photo.url} alt={`Preview of ${photo.name}`} /><p>Remember to attach this photo.</p></div>}
        {notes.length > 0 && <div className="flags"><h3>For builder review</h3><ul>{notes.map(n => <li key={n}>{n}</li>)}</ul></div>}
        <div className="actions">
          <button className="btn btn-dark" onClick={copy}>{copied === 'ok' ? 'Copied' : 'Copy request'}</button>
          <a className="btn btn-pink" href={INSTAGRAM} target="_blank" rel="noreferrer">Open Instagram <Arrow /><span className="sr"> (opens in a new tab)</span></a>
          <button className="link" onClick={() => to(last - 1)}>Back to edit</button>
        </div>
        <p role="status" className="status">{copied === 'ok' && 'Copied. Now paste it into a message to Kyle.'}{copied === 'fail' && 'Your browser blocked copying. The text is selected below, so copy it by hand.'}</p>
        {copied === 'fail' && <textarea ref={box} className="fallback" readOnly rows={12} value={text} aria-label="Request text" />}
      </div>
    );
  }
  const s = def.steps[step];
  return (
    <form noValidate onSubmit={submit} className="inquiry">
      <div className="form-head">
        {last > 1 && <p className="mono">Step {step + 1} of {last}</p>}
        <h2 ref={head} tabIndex={-1}>{s.title}</h2>{s.intro && <p>{s.intro}</p>}
        {picked && <p className="notice" role="status"><strong>Added:</strong> {picked}. Kyle confirms fit and availability.</p>}
        {Object.keys(errors).length > 0 && <p className="error" role="alert">{Object.keys(errors).length === 1 ? 'One answer needs' : `${Object.keys(errors).length} answers need`} attention.</p>}
      </div>
      <div className="fields">{s.fields.map(field)}</div>
      <div className="actions">
        <button className="btn btn-dark">{step === last - 1 ? 'Review request' : 'Continue'} <Arrow /></button>
        {step > 0 && <button type="button" className="link" onClick={() => to(step - 1)}>Back</button>}
        <p className="hint">Answers stay in this browser tab until you copy and send them.</p>
      </div>
    </form>
  );
}
