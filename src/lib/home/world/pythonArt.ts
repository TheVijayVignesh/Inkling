// Python only: a stone sanctuary built into a living headland. Coordinates are the original
// landmark's own drawing coordinates; in particular the flat-bottomed slab doorway is untouched.
export const PY_SANCTUARY = `
<g stroke="#111" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-55 11q-7-10-2-19l8-6 2-12 12-5 3-10 14-10 14 3 13-8 12 5 10 13 10 1 10 11 1 9 8 6-3 22z" fill="#245941"/>
  <path d="M-48-8l8-15 12-4 8-14 16 1 13-7 11 8 8 12 10 2 10 13-6 15-82 3z" fill="#648356"/>
  <path d="M-37-21l8-7 8 1 8-8 10 3 12-8 12 6 8 13 13 7-9 3-17-9-14-2-16 3-13 6z" fill="#77925e" stroke="#354d38" stroke-width="1.25"/>
  <path d="M-48 9l4-12 10-5 10 4 8-8 12 3 9-7 14 6 13-4 8 5 13 4 3 14z" fill="#3b7750"/>
  <path d="M-36 2l4-10 9-4 6-13 14-5 17 2 8 9 5 11 10 4 3 7v7h-76z" fill="#586957"/>
  <path d="M-28-6l10-4 5-10 9-5 13 1 5 7 7 2 4 9z" fill="#a6aa84"/>
  <path d="M-20 7v-14l5-8 8-3h14l8 3 5 8V7z" fill="#c1b898"/>
  <path d="M-15 9V-7l4-5h22l4 5V9z" fill="#777b63"/>
  <path d="M-8-12h16l5 4v18h-26V-8z" fill="#4e5648"/>
  <path d="M-20-4h5m-5 7h5m30-7h5m-5 7h5M-13-15l2 3m7-6v6m8-6v6m7-3-2 3M-26 0h-6m7 4h-4m53-5h9m-9 5h6" fill="none" stroke="#575849" stroke-width="1.4"/>
  <path d="M-8-22l3-3h10l3 3-3 3h-10z" fill="#c1af7b" stroke-width="1.25"/><path d="M-4-22q2-2 4 0t4 0" stroke="#857248" fill="none" stroke-width=".9"/>
  <path d="M-34 7h19l2 3h26l2-3h18l5 4-1 3H-39l-1-3z" fill="#a99e7d"/>
  <path d="M-35 11h67m-54 1v2m17-2v2m21-2v2" fill="none" stroke="#726955" stroke-width="1.1"/>
  <path d="M-52 6q-5-11 2-18 7 10 10 11-2-10 3-15 6 5 7 14 5-4 9-5-1 10-7 15z" fill="#5e9d54"/>
  <path d="M31 7q-6-7-4-17 7 2 11 9 0-10 6-16 6 8 4 15 5-6 10-3 0 8-6 14z" fill="#5c9c5c"/>
  <path d="M-47-5l7 8m3-12 3 9m4 4 5-3m62 1-6-7m12 8 2-13m3 15 6-5" fill="none" stroke="#3a6c48" stroke-width="1.2"/>
  <path d="M-43-23q5-2 9 0m-5 3q4-1 8 1m57-8q3 1 5 4m1-4 5 4M-9-38l-3 4m16-4 4 3m23 19 6 2" fill="none" stroke="#abc286" stroke-width="1.25"/>
  <path d="M31-18q3 6 1 12m2-7 4-2m-6 5-3-1m-47-10q-5 3-4 10m1-4-4-2m3 5 4-2" fill="none" stroke="#448650" stroke-width="1.55"/>
  <path d="M25 11l2-4h3l4 4m-58 0 1-4h3l2 4" fill="#bdad87" stroke-width="1.2"/>
  <circle cx="-33" cy="-2.5" r="1.25" fill="#edc36a" stroke="none"/><circle cx="49" cy="2" r="1.35" fill="#e5ab6c" stroke="none"/>
</g>`;

const SHORE = `
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- Three authored strata faces: darker verticuts, a narrow sunward cap, and subtle cracks near the water. -->
  <path d="M73-62q25 17 27 49l-1 34-14 24-24 17-31 8L-5 96l-33-18-35-19-30-40-3-29 19 25 20 30 35 15 25 13 32-19 31-8 18-19 12-24 2-29z" fill="#8a8870" stroke="#405d4e" stroke-width="1.45"/>
  <path d="M90-32l1 15-3 27-8 16-13 13-13 14-23 5-17 10-16 10-14-4-22-11-24-10-13-10-20-33-8-20 5 26 19 32 14 17 30 11 19 15 17-5 17-11 26-11 21-11 17-18 11-20 3-25z" fill="#696e58"/>
  <path d="M86-32q8 28-7 55L61 41 30 48 17 59-1 68l-28-12-34-16-21-27-6-15" stroke="#c4c092" stroke-width="2.8"/>
  <path d="M85 23l2 4-7 13m-12-8-1 9-12 8m-11-1-4 10-12 5m-11-2-2 8-15 7m-22-12 1 8 9 8m-24-19 2 6 10 6m-23-18 2 7 9 4m-31-29 2 6 10 10m-23-28 1 8 6 5m-12-20v7l4 6" stroke="#535947" stroke-width="1.2"/>
  <path d="M76-31l1 16-4 14-7 10-11 6m-83-73q12-4 21-14l16-13m-18 36q22-11 38-8l17 5m-95 30q1-9 11-18l14-5" stroke="#85b476" stroke-width="1.6" opacity=".78"/>
  <!-- A tiny retained terrace garden, separate from the high path taken by the original gardener. -->
  <path d="M35-67l8-9 15 1 14 11 3 10-8 5-21-8z" fill="#4d8c57" stroke="#345945" stroke-width="1.5"/>
  <path d="M37-65l8-9 12 1 12 10 3 6-8-2-18-6z" fill="#98a677" stroke="#4c644e" stroke-width="1.1"/>
  <path d="M42-65l5-7m0 10 7-10m-1 13 7-10m-1 12 7-7" stroke="#657d58" stroke-width="1.2"/>
  <path d="M48-70q-3-8-7-4l7 4q1-11 7-6zm13 6q-1-9-6-8l6 8q1-10 7-5z" fill="#528c56" stroke="#315742" stroke-width="1"/>
  <!-- Worn footway climbs from the dock along angled shallow treads; it ends underneath the original sanctuary. -->
  <path d="M-88 26q12-8 23-10 12 2 18-1 10-4 18-11l7 5q-9 13-19 16-10 5-22 1-12 3-22 7z" fill="#bdb992" stroke="#536148" stroke-width="1.35"/>
  <path d="M-80 22l4 7m4-11 3 7m7-8-1 8m8-8v8m7-10 2 7m4-10 5 6m1-11 6 6" stroke="#817f65" stroke-width="1.1"/>
</g>`;
const DOCK=`
<g stroke="#343b32" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M-117 43q16-1 30-12m-33 16q12 2 23-4m-38-3q6 2 15 0" fill="none" stroke="#e6f1e2"/>
  <path d="M-111 30l24-9 7 7-25 13z" fill="#a78053"/>
  <path d="M-110 30l5 6 24-12-6-3z" fill="#c5a36c"/>
  <path d="M-105 28l6 7m0-9 7 6m0-9 7 6" fill="none" stroke="#6c5439" stroke-width="1.15"/>
  <path d="M-111 28v11m8-6v10m19-22v10" fill="none" stroke-width="2.4"/>
  <path d="M-110 27q1 4 5 4m1 1q-2 3-5 1" fill="none" stroke="#eed8aa" stroke-width="1.05"/>
</g>`;

export function pythonCoastMarkup(id:string,phone=false):string {
  // The shoreline itself is untouched; the face and walk sit inside its real map clip.
  const placement=phone?'translate(111 120) scale(.83 .74)':'translate(1140 214)';
  return `<g data-python-coast="true" aria-hidden="true"><g clip-path="url(#${id})"><g transform="${placement}">${SHORE}</g></g><g transform="${placement}">${DOCK}</g></g>`;
}
