import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';

// ตัววัดที่สร้างเอง
const pizzasOrdered = new Counter('pizzas_ordered');           // สั่งสำเร็จกี่ถาด
const orderFlowTime = new Trend('order_flow_duration', true);  // เวลาที่ลูกค้ารอทั้ง flow (true = หน่วยเป็นเวลา)

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // เพิ่มเป็น 10 คน
    { duration: '1m', target: 10 },  // คงไว้
    { duration: '30s', target: 0 },  // ลดจนหมด
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    'http_req_duration{name:home}': ['p(95)<1000'],  // เกณฑ์ของหน้าแรก
    'http_req_duration{name:pizza}': ['p(95)<1000'], // เกณฑ์ของการสั่งพิซซ่า
    order_flow_duration: ['p(95)<2000'],             // รอรวมทั้ง flow ไม่เกิน 2 วินาที
    pizzas_ordered: ['count>0'],                     // ต้องสั่งได้จริงอย่างน้อย 1 ถาด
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

// data คือค่าที่ setup() return มา
export default function (data) {
  // 1. เปิดหน้าแรก
  const home = http.get(BASE_URL, { tags: { name: 'home' } });
  check(home, { 'home status is 200': (r) => r.status === 200 });
  sleep(1);

  // 2. สั่งพิซซ่า
  const order = {
    maxCaloriesPerSlice: 500,
    mustBeVegetarian: false,
    excludedIngredients: ['pepperoni'],
    maxNumberOfToppings: 6,
    minNumberOfToppings: 2,
  };
  const pizza = http.post(`${BASE_URL}/api/pizza`, JSON.stringify(order), {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${data.token}`,
    },
    tags: { name: 'pizza' },
  });
  check(pizza, {
    'pizza status is 200': (r) => r.status === 200,
    'got a pizza name': (r) => r.status === 200 && r.json('pizza.name') !== undefined,
  });

  // 3. เก็บค่าลงตัววัดของเรา
  if (pizza.status === 200) {
    pizzasOrdered.add(1);
    orderFlowTime.add(home.timings.duration + pizza.timings.duration);
  }
  sleep(1);
}