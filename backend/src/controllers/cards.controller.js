import { env } from '../config/env.js';
import { developerProfile, getDeveloperByUsername } from '../services/dev.js';
import { badgeSvg, shareCardSvg } from '../services/cards.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const send = (res, svg) => {
  res.set({
    'Content-Type': 'image/svg+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
    // helmet defaults to same-origin, which would stop other sites (a README, the Vercel app) loading the image
    'Cross-Origin-Resource-Policy': 'cross-origin',
  }).send(svg);
};
const host = () => env.clientUrl.split(',')[0].replace(/^https?:\/\//, '').replace(/\/+$/, '');

export const shareCard = asyncHandler(async (req, res) => {
  const user = await getDeveloperByUsername(req.params.username);
  send(res, shareCardSvg(await developerProfile(user), host()));
});
export const badge = asyncHandler(async (req, res) => {
  const user = await getDeveloperByUsername(req.params.username);
  send(res, badgeSvg(await developerProfile(user)));
});
