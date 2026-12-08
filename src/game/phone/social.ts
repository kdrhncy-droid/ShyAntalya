export interface SocialPost { id: string; caption: string; image: string; createdAt: number; likes: number; liked: boolean; comments: string[] }
export interface SocialState { posts: SocialPost[]; followers: number; live: boolean; liveSeconds: number; liveEarnings: number; liveComments: string[] }
export function createSocialState(): SocialState { return { posts: [], followers: 0, live: false, liveSeconds: 0, liveEarnings: 0, liveComments: [] }; }
function validImage(value: unknown): value is string { return typeof value === 'string' && value.length < 180_000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value); }
export function normalizeSocial(value: unknown): SocialState {
  if (!value || typeof value !== 'object' || !Array.isArray((value as SocialState).posts)) return createSocialState();
  const posts: SocialPost[] = [];
  for (const raw of (value as SocialState).posts) {
    if (!raw || typeof raw.id !== 'string' || typeof raw.caption !== 'string' || !validImage(raw.image)) continue;
    posts.push({ id: raw.id.slice(0, 80), caption: raw.caption.slice(0, 280), image: raw.image,
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : 0,
      likes: Number.isFinite(raw.likes) ? Math.max(0, Math.min(1_000_000, Math.floor(raw.likes))) : 0,
      liked: raw.liked === true, comments: Array.isArray(raw.comments) ? raw.comments.filter(c => typeof c === 'string').slice(0, 30).map(c => c.slice(0, 160)) : [] });
    if (posts.length === 10) break;
  }
  const v = value as Partial<SocialState>;
  const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) ? Math.min(1_000_000, Math.max(0, n)) : 0;
  // A stream is an in-session simulation; never restart it silently on load.
  return { posts, followers: count(v.followers), live: false, liveSeconds: count(v.liveSeconds), liveEarnings: count(v.liveEarnings), liveComments: Array.isArray(v.liveComments) ? v.liveComments.filter(c => typeof c === 'string').slice(-5).map(c => c.slice(0, 160)) : [] };
}
export function addPost(social: SocialState, image: string, caption: string, createdAt = Date.now()): { social: SocialState; error?: string } {
  if (!validImage(image)) return { social, error: 'Önce kamerayla geçerli bir fotoğraf çek.' };
  if (caption.trim().length > 280) return { social, error: 'Açıklama en fazla 280 karakter olabilir.' };
  if (social.posts.length >= 10) return { social, error: 'Yerel fotoğraf alanı dolu; önce bir gönderi sil.' };
  return { social: { ...social, followers: Math.min(1_000_000, social.followers + 5), posts: [{ id: `${createdAt}-${Math.random().toString(36).slice(2, 9)}`, caption: caption.trim(), image, createdAt, likes: 0, liked: false, comments: [] }, ...social.posts] } };
}
export function toggleLike(social: SocialState, id: string): SocialState {
  return { ...social, posts: social.posts.map(p => p.id === id ? { ...p, liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) } : p) };
}
export function commentOnPost(social: SocialState, id: string, comment: string): SocialState {
  const text = comment.trim(); if (!text || text.length > 160) return social;
  return { ...social, posts: social.posts.map(p => p.id === id && p.comments.length < 30 ? { ...p, comments: [...p.comments, text] } : p) };
}
export function deletePost(social: SocialState, id: string): SocialState { return { ...social, posts: social.posts.filter(p => p.id !== id) }; }

/** Fictional local audience, not a network stream or real-world revenue. */
export function toggleLive(social: SocialState): SocialState {
  return social.live ? { ...social, live: false } : { ...social, live: true, liveSeconds: 0, liveEarnings: 0, liveComments: [] };
}
export function tickLive(social: SocialState): { social: SocialState; income: number } {
  if (!social.live) return { social, income: 0 };
  const seconds = Math.min(1_000_000, social.liveSeconds + 1);
  if (seconds % 10 !== 0) return { social: { ...social, liveSeconds: seconds }, income: 0 };
  const messages = ['Güzel manzara!', 'Kolay gelsin!', 'Antalya turu harika.', 'Yola dikkat!', 'Selamlar!'];
  const income = Math.min(50, 5 + Math.floor(social.followers / 20));
  return { income, social: { ...social, liveSeconds: seconds, followers: Math.min(1_000_000, social.followers + 2), liveEarnings: Math.min(1_000_000, social.liveEarnings + income), liveComments: [...social.liveComments, messages[(seconds / 10 - 1) % messages.length]].slice(-5) } };
}
