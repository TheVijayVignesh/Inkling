export const PROJECTS = [
  { id: 1, name: 'Website redesign', archived: false, tasks: ['Audit the old pages', 'Pick a type scale', 'Build the new header'] },
  { id: 2, name: 'Mobile app', archived: false, tasks: ['Set up push notifications', 'Fix the login crash'] },
  { id: 3, name: 'Data pipeline', archived: false, tasks: ['Move jobs to the new queue'] },
  { id: 4, name: 'Old intranet', archived: true, tasks: ['Export the wiki'] },
  { id: 5, name: 'Launch party', archived: true, tasks: ['Send thank-you notes', 'Settle the bill'] },
];

export const findProject = (id) => PROJECTS.find((project) => String(project.id) === id);
