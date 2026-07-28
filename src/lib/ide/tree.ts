// File tree model built from flat repo paths. Folders first, then files, alphabetically.

export interface TreeNode {
  name: string;
  path: string; // full path; folders have no trailing slash
  type: 'folder' | 'file';
  children: TreeNode[];
}

export function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', type: 'folder', children: [] };
  for (const p of paths) {
    const parts = p.split('/');
    let node = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/');
      const type = i === parts.length - 1 ? 'file' : 'folder';
      let child = node.children.find((c) => c.name === part && c.type === type);
      if (!child) node.children.push((child = { name: part, path, type, children: [] }));
      node = child;
    });
  }
  const sort = (n: TreeNode) => {
    n.children.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1));
    n.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

export interface VisibleRow {
  node: TreeNode;
  depth: number;
}

/**
 * Rows to render given expanded folders. With a filter, only files whose path contains it
 * (case-insensitive) and their ancestor folders are shown, all expanded.
 */
export function visibleRows(nodes: TreeNode[], expanded: Set<string>, filter = ''): VisibleRow[] {
  const f = filter.trim().toLowerCase();
  const rows: VisibleRow[] = [];
  const matches = (n: TreeNode): boolean =>
    n.type === 'file' ? n.path.toLowerCase().includes(f) : n.children.some(matches);
  const walk = (list: TreeNode[], depth: number) => {
    for (const n of list) {
      if (f && !matches(n)) continue;
      rows.push({ node: n, depth });
      if (n.type === 'folder' && (f || expanded.has(n.path))) walk(n.children, depth + 1);
    }
  };
  walk(nodes, 0);
  return rows;
}

/** Folder paths that contain `file`, so it can be revealed. */
export function ancestors(file: string): string[] {
  const parts = file.split('/');
  return parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join('/'));
}
