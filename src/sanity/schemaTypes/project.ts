import { defineField, defineType } from 'sanity';

export const project = defineType({
  name: 'project',
  title: 'Portfolio project',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', title: 'Project name', validation: (rule) => rule.required() }),
    defineField({ name: 'domain', type: 'string', title: 'Website domain', description: 'No https://, for example example.com', validation: (rule) => rule.required() }),
    defineField({
      name: 'image',
      type: 'image',
      title: 'Screenshot',
      options: { hotspot: true },
      description: 'The top of the image is shown on cards, so set the hotspot on the part to keep visible.',
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'order', type: 'number', title: 'Display order', description: 'Lower numbers appear first. The first 6 show before "Show all".', initialValue: 100 }),
  ],
  orderings: [{ title: 'Display order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'domain', media: 'image' } },
});
