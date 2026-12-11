import axios from 'axios';
import { logger } from '../../utils/logger.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createGithubClient(token) {
  const http = axios.create({
    baseURL: 'https://api.github.com',
    timeout: 20000,
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'gitrank',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // Respect rate limits: wait for reset on 403/429 with remaining=0, retry once.
  async function request(config, attempt = 0) {
    try {
      const res = await http.request(config);
      const remaining = Number(res.headers['x-ratelimit-remaining']);
      if (remaining === 0 && res.headers['x-ratelimit-reset']) {
        const wait = Math.min(Number(res.headers['x-ratelimit-reset']) * 1000 - Date.now(), 60000);
        if (wait > 0) await sleep(wait);
      }
      return res;
    } catch (err) {
      const r = err.response;
      if (r && (r.status === 403 || r.status === 429) && attempt < 1) {
        const reset = Number(r.headers['x-ratelimit-reset']) * 1000 - Date.now();
        const retryAfter = Number(r.headers['retry-after']) * 1000;
        const wait = Math.min(Math.max(retryAfter || reset || 5000, 1000), 60000);
        logger.warn(`GitHub rate limited, waiting ${Math.round(wait / 1000)}s`);
        await sleep(wait);
        return request(config, attempt + 1);
      }
      throw err;
    }
  }

  return {
    hasToken: Boolean(token),
    async get(url, params) { return (await request({ method: 'get', url, params })).data; },
    // Follows pagination up to maxPages pages.
    async paginate(url, params = {}, maxPages = 5, pick = (d) => d) {
      const out = [];
      for (let page = 1; page <= maxPages; page++) {
        const data = pick((await request({ method: 'get', url, params: { per_page: 100, ...params, page } })).data);
        out.push(...data);
        if (data.length < 100) break;
      }
      return out;
    },
    async graphql(query, variables) {
      const res = await request({ method: 'post', url: '/graphql', data: { query, variables } });
      if (res.data.errors?.length && !res.data.data) throw new Error(res.data.errors[0].message);
      return res.data.data;
    },
  };
}
