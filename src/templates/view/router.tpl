import { createRouter, createWebHistory } from 'vue-router';
{{imports}}

const routes = [
{{routes}}
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach(async (to) => {
{{guard}}
});

export default router;
