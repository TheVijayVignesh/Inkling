export function sqlStatements(text: string): [number, number][];
export function isRestoreScript(text: string): boolean;
export function copyFromStdin(statement: string): { sql: string; data: string } | null;
