import React, { useState } from 'react';
import type { SocialState } from '../../game/phone/social';

export function SocialPanel({ social, draft, onPublish, onLike, onComment, onDelete, onCamera, onToggleLive }: {
 social: SocialState; draft: string | null; onPublish: (caption: string) => string | undefined;
 onLike: (id: string) => void; onComment: (id: string, text: string) => void; onDelete: (id: string) => void; onCamera: () => void; onToggleLive: () => void;
}) {
 const [caption, setCaption] = useState(''); const [error, setError] = useState(''); const [comments, setComments] = useState<Record<string, string>>({});
 return <section className="space-y-3" data-testid="social-panel">
  <p className="text-xs text-slate-400">Antalya Akış · sadece bu cihazda saklanan oyun içi paylaşımlar</p>
  <div data-testid="live-panel" className="rounded-xl bg-slate-800 p-3 text-xs text-white space-y-2">
   <p>Kurgu takipçi: {social.followers} · Yayın geliri: {social.liveEarnings} ₺</p>
   <p className="text-slate-400">Yayın, izleyiciler ve gelir yalnızca oyun içi simülasyondur; internete video gönderilmez. Telefon kapalıyken ilerler.</p>
   <button type="button" onClick={onToggleLive} className="w-full rounded-lg bg-rose-700 p-2 font-bold">{social.live ? 'Yayını bitir' : 'Kurgu yayını başlat'}</button>
   {social.live && <p>Yayında · {social.liveSeconds} sn · {Math.max(1, Math.floor(social.followers / 4))} sanal izleyici</p>}
   {social.liveComments.map((comment, i) => <p key={i} className="text-slate-300">İzleyici: {comment}</p>)}
  </div>
  {draft ? <div className="space-y-2 rounded-xl bg-slate-800 p-3"><img src={draft} alt="Paylaşılacak fotoğraf" className="w-full rounded-lg"/><textarea value={caption} maxLength={280} onChange={e => setCaption(e.target.value)} aria-label="Gönderi açıklaması" placeholder="Bir açıklama yaz..." className="w-full rounded-lg bg-slate-950 p-2 text-sm text-white"/>{error && <p role="alert" className="text-xs text-red-300">{error}</p>}<button type="button" onClick={() => { const e = onPublish(caption); setError(e ?? ''); if (!e) setCaption(''); }} className="w-full rounded-lg bg-fuchsia-600 p-2 text-sm font-bold text-white">Paylaş</button></div> : <button type="button" onClick={onCamera} className="w-full rounded-lg bg-slate-700 p-2 text-sm font-bold text-white">Kameradan fotoğraf ekle</button>}
  {social.posts.length === 0 && <p className="text-xs text-slate-400">Henüz paylaşım yok.</p>}
  {social.posts.map(post => <article key={post.id} className="space-y-2 rounded-xl bg-slate-800 p-3 text-white"><div className="flex justify-between text-xs"><strong>Sen</strong><button type="button" onClick={() => onDelete(post.id)} aria-label="Gönderiyi sil" className="text-rose-300">Sil</button></div><img src={post.image} alt="Gönderi fotoğrafı" className="w-full rounded-lg"/><p className="break-words text-xs">{post.caption}</p><button type="button" onClick={() => onLike(post.id)} className="text-sm" aria-label={post.liked ? 'Beğeniyi kaldır' : 'Beğen'}>{post.liked ? '♥' : '♡'} {post.likes}</button>{post.comments.map((c, i) => <p key={i} className="break-words text-xs text-slate-300">Sen: {c}</p>)}<form className="flex gap-1" onSubmit={e => { e.preventDefault(); onComment(post.id, comments[post.id] ?? ''); setComments({...comments, [post.id]: ''}); }}><input aria-label="Yorum yaz" value={comments[post.id] ?? ''} onChange={e => setComments({...comments, [post.id]: e.target.value})} maxLength={160} className="min-w-0 flex-1 rounded-lg bg-slate-950 p-2 text-xs"/><button className="text-xs text-sky-300">Yorumla</button></form></article>)}
 </section>;
}
