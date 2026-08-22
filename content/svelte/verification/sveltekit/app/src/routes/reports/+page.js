export async function load({ data }) {
  const where = typeof window === 'undefined' ? 'server' : 'browser';
  console.log('[universal-load] ' + where);
  return { ...data, where };
}
