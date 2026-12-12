import { defineField, defineType } from 'sanity';

export const iconOptions = [
  { title: 'Code', value: 'code' },
  { title: 'Layout', value: 'layout' },
  { title: 'Gem', value: 'gem' },
  { title: 'Shopping cart', value: 'cart' },
  { title: 'Cloud', value: 'cloud' },
  { title: 'Chart', value: 'chart' },
  { title: 'Pencil', value: 'pencil' },
  { title: 'Network', value: 'network' },
  { title: 'Rocket', value: 'rocket' },
];

export const service = defineType({
  name: 'service',
  title: 'Service',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'text', type: 'text', title: 'Description', rows: 3, validation: (rule) => rule.required() }),
    defineField({ name: 'icon', type: 'string', options: { list: iconOptions }, initialValue: 'code', validation: (rule) => rule.required() }),
    defineField({ name: 'order', type: 'number', title: 'Display order', description: 'Lower numbers appear first.', initialValue: 100 }),
  ],
  orderings: [{ title: 'Display order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', subtitle: 'text' } },
});
