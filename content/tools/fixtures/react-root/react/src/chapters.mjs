// Test fixture for content/tools/build-react.test.ts and scripts/fixtures/build-react-fixtures.mjs: two tiny React lessons (not content).
export const chapters = [{ n: 0, title: 'Fixture chapter', blurb: 'Two lessons for the engine tests.', needs: { language: 'js', upTo: 0 } }];
export const concepts = [
  { id: 'react-fx-render', chapter: 0, new: true, title: 'Rendering a component', prerequisites: [] },
  { id: 'react-fx-state', chapter: 0, new: true, title: 'State and effects', prerequisites: ['react-fx-render'] },
];
