const QA_DATABASE_PATTERN = /^litecore_qa_[0-9]{13}_[a-f0-9]{12}$/;
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

function main(): void {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    fail();
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    fail();
  }

  const encodedName = url.pathname.slice(1);
  let database = '';
  try {
    database = decodeURIComponent(encodedName);
  } catch {
    fail();
  }

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !LOCAL_HOSTS.has(url.hostname.toLowerCase()) ||
    !QA_DATABASE_PATTERN.test(database) ||
    process.env.LITECORE_QA_RUNNER !== '1' ||
    process.env.LITECORE_QA_DATABASE !== database
  ) {
    fail();
  }

  console.log(`QA target guard: verified isolated database ${database}.`);
}

function fail(): never {
  throw new Error(
    'test:regression is restricted to the isolated QA runner. Use npm.cmd run test:qa.',
  );
}

main();
