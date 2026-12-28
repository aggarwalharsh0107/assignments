const assert = require('assert');
const { spawn } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function startServer(folder, port) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['server.js'], {
      cwd: path.join(ROOT, folder),
      env: { ...process.env, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stderr = '';
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.stdout.once('data', () => resolve(child));
    child.once('error', reject);
    child.once('exit', (code) => {
      reject(new Error(`${folder} exited early with code ${code}: ${stderr}`));
    });
  });
}

async function stopServer(child) {
  if (!child.killed) {
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
  }
}

async function testAssignment1() {
  const child = await startServer('assignment-1-product-management-api', 4301);
  const base = 'http://127.0.0.1:4301';
  try {
    let res = await fetch(`${base}/products`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await res.json()).count, 5);

    res = await fetch(`${base}/products/category/Electronics`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await res.json()).count, 2);

    res = await fetch(`${base}/products/category/NonExistent`);
    assert.strictEqual(res.status, 404);

    res = await fetch(`${base}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Webcam', category: 'Electronics', price: 1999, quantity: 8 })
    });
    assert.strictEqual(res.status, 201);
    const createdId = (await res.json()).product.id;

    res = await fetch(`${base}/products/${createdId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: 1799 })
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await res.json()).product.price, 1799);

    res = await fetch(`${base}/products/${createdId}`, { method: 'DELETE' });
    assert.strictEqual(res.status, 200);

    console.log('PASS Assignment 1');
  } finally {
    await stopServer(child);
  }
}

async function testAssignment2() {
  const child = await startServer('assignment-2-library-management-system', 4302);
  const base = 'http://127.0.0.1:4302';
  try {
    let res = await fetch(`${base}/`);
    assert.strictEqual(res.status, 200);
    assert.match(await res.text(), /Athenaeum/);

    res = await fetch(`${base}/api/books`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual((await res.json()).stats.total, 6);

    res = await fetch(`${base}/api/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Refactoring',
        author: 'Martin Fowler',
        isbn: '978-0134757599',
        genre: 'Software Engineering',
        year: 2018
      })
    });
    assert.strictEqual(res.status, 201);
    const bookId = (await res.json()).book.id;

    res = await fetch(`${base}/api/books/${bookId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Borrowed' })
    });
    assert.strictEqual(res.status, 200);

    res = await fetch(`${base}/api/books/${bookId}`, { method: 'DELETE' });
    assert.strictEqual(res.status, 200);

    console.log('PASS Assignment 2');
  } finally {
    await stopServer(child);
  }
}

async function testAssignment3() {
  const child = await startServer('assignment-3-static-header-server', 4303);
  const base = 'http://127.0.0.1:4303';
  try {
    let res = await fetch(`${base}/`);
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/plain/);
    assert.strictEqual(res.headers.get('x-custom-header'), 'PlainText-Greeting');

    res = await fetch(`${base}/about`);
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);

    res = await fetch(`${base}/info`);
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\/json/);

    res = await fetch(`${base}/unknown`);
    assert.strictEqual(res.status, 404);

    console.log('PASS Assignment 3');
  } finally {
    await stopServer(child);
  }
}

async function testAssignment4() {
  const child = await startServer('assignment-4-railway-booking-graphql', 4304);
  const gql = async (query) => {
    const res = await fetch('http://127.0.0.1:4304/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    return res.json();
  };
  try {
    const search = await gql('{ searchTrains(source:"Delhi", destination:"Mumbai") { id availableSeats } }');
    assert.strictEqual(search.data.searchTrains.length, 2);

    const booked = await gql(
      'mutation { bookTicket(input:{ trainId:"1", passengerName:"Test User", passengerAge:22, seatClass:AC_3 }) { pnr status train { availableSeats } } }'
    );
    assert.strictEqual(booked.data.bookTicket.status, 'CONFIRMED');
    const pnr = booked.data.bookTicket.pnr;

    const soldOut = await gql(
      'mutation { bookTicket(input:{ trainId:"3", passengerId:"1", seatClass:SLEEPER }) { pnr } }'
    );
    assert.ok(soldOut.errors && soldOut.errors.length === 1);

    const cancelled = await gql(`mutation { cancelTicket(pnr:"${pnr}") { status train { availableSeats } } }`);
    assert.strictEqual(cancelled.data.cancelTicket.status, 'CANCELLED');

    console.log('PASS Assignment 4');
  } finally {
    await stopServer(child);
  }
}

async function testAssignment5Schema() {
  const Student = require(path.join(ROOT, 'assignment-5-student-records-api', 'models', 'Student'));
  const controller = require(path.join(
    ROOT,
    'assignment-5-student-records-api',
    'controllers',
    'studentController'
  ));

  const valid = new Student({
    name: 'Harsh Aggarwal',
    email: 'HARSH@example.com',
    age: 21,
    course: 'B.Tech CSE'
  });
  assert.strictEqual(valid.validateSync(), undefined);
  assert.strictEqual(valid.email, 'harsh@example.com');
  assert.ok(valid.enrollmentDate instanceof Date);

  const underage = new Student({ name: 'Young', email: 'y@example.com', age: 16, course: 'CS' });
  assert.ok(underage.validateSync().errors.age);

  const res = {
    code: null,
    status(c) {
      this.code = c;
      return this;
    },
    json() {
      return this;
    }
  };
  await controller.getStudentById({ params: { id: 'not-an-objectid' } }, res);
  assert.strictEqual(res.code, 400);

  console.log('PASS Assignment 5 (schema & ObjectId validation)');
}

(async () => {
  await testAssignment1();
  await testAssignment2();
  await testAssignment3();
  await testAssignment4();
  await testAssignment5Schema();
  console.log('All assignment tests passed.');
})().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
