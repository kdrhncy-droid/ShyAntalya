import React, { useState } from 'react';
import type { PhoneState } from '../../game/phone/contacts';

export function ContactsPanel({ phone, onAdd, onRemove }: { phone: PhoneState; onAdd: (name: string, number: string) => string | undefined; onRemove: (id: string) => void }) {
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [error, setError] = useState('');
  return <section className="space-y-3" data-testid="contacts-panel">
    <div className="rounded-2xl bg-slate-800 p-3 text-slate-100"><div className="text-xs text-slate-400">Benim numaram · oyun içi</div><strong data-testid="own-phone-number">{phone.number}</strong></div>
    <form className="space-y-2 rounded-2xl bg-slate-800 p-3" onSubmit={event => {
      event.preventDefault(); const problem = onAdd(name, number); setError(problem ?? '');
      if (!problem) { setName(''); setNumber(''); }
    }}>
      <label className="block text-xs text-slate-300">İsim<input aria-label="Kişi adı" value={name} maxLength={40} onChange={e => setName(e.target.value)} className="mt-1 w-full rounded-lg bg-slate-950 p-2 text-white" /></label>
      <label className="block text-xs text-slate-300">Numara<input aria-label="Kişi numarası" type="tel" value={number} onChange={e => setNumber(e.target.value)} className="mt-1 w-full rounded-lg bg-slate-950 p-2 text-white" placeholder="05XX XXX XX XX" /></label>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      <button className="w-full rounded-lg bg-emerald-600 p-2 text-sm font-bold text-white" type="submit">Kişiyi Kaydet</button>
    </form>
    <div className="space-y-2">{phone.contacts.length === 0 && <p className="text-xs text-slate-400">Henüz kayıtlı kişi yok.</p>}{phone.contacts.map(c => <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-800 p-3 text-white"><div><div className="font-bold text-sm">{c.name}</div><div className="text-xs text-slate-400">{c.number}</div></div><button type="button" aria-label={`${c.name} kişisini sil`} onClick={() => onRemove(c.id)} className="text-xs text-rose-300">Sil</button></div>)}</div>
  </section>;
}
