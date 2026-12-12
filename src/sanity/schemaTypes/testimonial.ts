import { defineField, defineType } from 'sanity';

export const testimonial = defineType({
  name: 'testimonial',
  title: 'Testimonial',
  type: 'document',
  fields: [
    defineField({ name: 'quote', type: 'text', rows: 6, validation: (rule) => rule.required() }),
    defineField({ name: 'name', type: 'string', title: 'Client name', validation: (rule) => rule.required() }),
    defineField({ name: 'role', type: 'string', title: 'Role and organization' }),
    defineField({ name: 'order', type: 'number', title: 'Display order', description: 'Lower numbers appear first.', initialValue: 100 }),
  ],
  orderings: [{ title: 'Display order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'role' } },
});
