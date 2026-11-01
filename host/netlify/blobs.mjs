// Netlify Blobs: the stores of the reviews ("reviews", one entry per review, key r/<id>) and of the account progress
// ("progress", key u/<user id>), in the shape reviews.mjs and progress.mjs ask for.
import { getStore } from '@netlify/blobs';

const blobs = name => getStore({ name, consistency: 'strong' });
export const reviewStore = () => ({
  async list() { const st = blobs('reviews'), { blobs: found } = await st.list({ prefix: 'r/' }); return Promise.all(found.map(b => st.get(b.key, { type: 'json' }).catch(() => null))); },
  add: r => blobs('reviews').setJSON('r/' + r.id, r),
  remove: id => blobs('reviews').delete('r/' + id),
});
export const progressStore = () => ({
  get: id => blobs('progress').get('u/' + id, { type: 'json' }),
  put: (id, doc) => blobs('progress').setJSON('u/' + id, doc),
  remove: id => blobs('progress').delete('u/' + id),
});
