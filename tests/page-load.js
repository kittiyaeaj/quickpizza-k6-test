import http from 'k6/http';
import { check, sleep } from 'k6';

// อัด request ด้วย k6 Studio แล้วนำมาปรับเอง
const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // เพิ่มเป็น 10 คน
    { duration: '1m', target: 10 },  // คงไว้
    { duration: '30s', target: 0 },  // ลดจนหมด
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{step:open_page}': ['p(95)<1000'],   // ทุก request ตอนเปิดหน้าเว็บ
    'http_req_duration{step:order_pizza}': ['p(95)<1000'], // ตอนกดสั่งพิซซ่า
  },
};

// ทำครั้งเดียวก่อนเริ่มเทสต์: สมัคร user แล้ว login เอา token
export function setup() {
  const user = JSON.stringify({ username: `k6_${Date.now()}`, password: `pw_${Date.now()}` });
  const params = { headers: { 'Content-Type': 'application/json' } };

  http.post(`${BASE_URL}/api/users`, user, params);
  const login = http.post(`${BASE_URL}/api/users/token/login`, user, params);

  if (login.status !== 200) {
    throw new Error(`Setup: login failed with status ${login.status}`);
  }
  return { token: login.json('token') };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Token ${data.token}`,
  };

  // 1. เปิดหน้าเว็บ: เบราว์เซอร์ยิง 4 request นี้ให้เอง
  const openPage = { headers, tags: { step: 'open_page' } };

  const home = http.get(`${BASE_URL}/`, openPage);
  check(home, { 'home status is 200': (r) => r.status === 200 });

  const config = http.get(`${BASE_URL}/api/config`, openPage);
  check(config, { 'config status is 200': (r) => r.status === 200 });

  const quotes = http.get(`${BASE_URL}/api/quotes`, openPage);
  check(quotes, { 'quotes status is 200': (r) => r.status === 200 });

  const tools = http.get(`${BASE_URL}/api/tools`, openPage);
  check(tools, { 'tools status is 200': (r) => r.status === 200 });

  sleep(1);

  // 2. กดปุ่ม Pizza, Please!
  const order = {
    maxCaloriesPerSlice: 1000,
    mustBeVegetarian: false,
    excludedIngredients: [],
    excludedTools: [],
    maxNumberOfToppings: 5,
    minNumberOfToppings: 2,
    customName: '',
  };
  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(order), {
    headers,
    tags: { step: 'order_pizza' },
  });
  check(pizza, { 'pizza status is 200': (r) => r.status === 200 });

  sleep(1);
}