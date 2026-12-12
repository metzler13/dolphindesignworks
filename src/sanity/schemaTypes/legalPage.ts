import { defineField, defineType } from 'sanity';

export const legalPage = defineType({
  name: 'legalPage',
  title: 'Standalone page',
  type: 'document',
  description: 'Pages such as Privacy Policy and Terms of Service, served at dolphindesignworks.com/<slug>/.',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'slug', type: 'slug', title: 'URL slug', options: { source: 'title', maxLength: 96 }, validation: (rule) => rule.required() }),
    defineField({ name: 'seoTitle', type: 'string', title: 'Search title', description: 'Optional. Defaults to "<Title> | Dolphin Design Works".' }),
    defineField({ name: 'description', type: 'text', title: 'Meta description', rows: 3, validation: (rule) => rule.required().max(300) }),
    defineField({ name: 'updatedDate', type: 'datetime', title: 'Last updated on' }),
    defineField({ name: 'body', type: 'blockContent', title: 'Body' }),
    defineField({ name: 'wpId', type: 'number', title: 'Old WordPress ID', description: 'Used only to forward old /?page_id=123 links.' }),
  ],
  preview: { select: { title: 'title', subtitle: 'slug.current' } },
});
