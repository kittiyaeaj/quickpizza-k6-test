import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://quickpizza.grafana.com';
const TOKEN = 'abcdef0123456789'; // token สาธารณะของ QuickPizza 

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
  },
};

export default function () {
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
      Authorization: `Token ${TOKEN}`,
    },
    tags: { name: 'pizza' },
  });
  check(pizza, {
    'pizza status is 200': (r) => r.status === 200,
    'got a pizza name': (r) => r.status === 200 && r.json('pizza.name') !== undefined,
  });
  sleep(1);
}