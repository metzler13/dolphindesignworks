// Connects EmDash's database content to Astro. Query it with getEmDashCollection() / getEmDashEntry().
import { defineLiveCollection } from 'astro:content';
import { emdashLoader } from 'emdash/runtime';

export const collections = {
  _emdash: defineLiveCollection({ loader: emdashLoader() }),
};
