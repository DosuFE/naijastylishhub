export function resolveBenchmarkDatabaseUrl(): string {
  const benchmarkUrl = process.env.BENCHMARK_DATABASE_URL?.trim();
  const devUrl = process.env.DATABASE_URL?.trim();

  if (!benchmarkUrl) {
    throw new Error(
      'BENCHMARK_DATABASE_URL is required. Point it at an isolated Neon branch or staging database — never the normal development database.',
    );
  }

  if (devUrl && benchmarkUrl === devUrl && !process.argv.includes('--force')) {
    throw new Error(
      'Refusing to run: BENCHMARK_DATABASE_URL equals DATABASE_URL. Create a dedicated benchmark database or pass --force if you accept the risk.',
    );
  }

  return benchmarkUrl;
}

export function parseDatabaseName(connectionString: string): string {
  try {
    const normalized = connectionString.replace(
      /^postgresql:\/\//,
      'http://',
    );
    const url = new URL(normalized);
    return decodeURIComponent(url.pathname.replace(/^\//, '')).split('?')[0] ?? '';
  } catch {
    return '';
  }
}

export function assertBenchmarkTargetLooksSafe(connectionString: string): void {
  if (process.env.BENCHMARK_ALLOW_RESET === 'true') {
    return;
  }

  const dbName = parseDatabaseName(connectionString).toLowerCase();

  if (/benchmark|hp84|perf|staging/.test(dbName)) {
    return;
  }

  throw new Error(
    `Database "${dbName || '(unknown)'}" does not look like a disposable benchmark target. Set BENCHMARK_ALLOW_RESET=true to override.`,
  );
}
