import { defineArrayMember, defineField, defineType } from 'sanity';

export const post = defineType({
  name: 'post',
  title: 'Blog post',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({
      name: 'slug',
      type: 'slug',
      title: 'URL slug',
      description: 'The post is served at dolphindesignworks.com/<slug>/. Changing it after publishing breaks existing links.',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      type: 'text',
      title: 'Summary / meta description',
      description: 'Shown on article cards and in Google and social previews. About 150 to 160 characters works best.',
      rows: 3,
      validation: (rule) => rule.required().max(300).warning('Long descriptions get cut off in search results.'),
    }),
    defineField({ name: 'pubDate', type: 'datetime', title: 'Published on', validation: (rule) => rule.required() }),
    defineField({ name: 'updatedDate', type: 'datetime', title: 'Last updated on' }),
    defineField({
      name: 'heroImage',
      type: 'image',
      title: 'Hero image',
      options: { hotspot: true },
      fields: [defineField({ name: 'alt', type: 'string', title: 'Alternative text', validation: (rule) => rule.warning('Add alt text for accessibility and SEO.') })],
    }),
    defineField({
      name: 'categories',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
    }),
    defineField({ name: 'body', type: 'blockContent', title: 'Body' }),
    defineField({
      name: 'wpId',
      type: 'number',
      title: 'Old WordPress ID',
      description: 'Used only to forward old /?p=123 links. Leave blank for new posts.',
      group: 'legacy',
    }),
  ],
  groups: [{ name: 'legacy', title: 'Legacy' }],
  orderings: [{ title: 'Newest first', name: 'pubDateDesc', by: [{ field: 'pubDate', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', subtitle: 'pubDate', media: 'heroImage' },
    prepare: ({ title, subtitle, media }) => ({ title, subtitle: subtitle ? new Date(subtitle).toLocaleDateString('en-US') : 'No date', media }),
  },
});
