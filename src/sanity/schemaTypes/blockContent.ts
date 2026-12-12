import { defineArrayMember, defineField, defineType } from 'sanity';

/** Rich text used for blog posts and legal pages (Portable Text). */
export const blockContent = defineType({
  title: 'Rich text',
  name: 'blockContent',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Normal', value: 'normal' },
        { title: 'Heading 2', value: 'h2' },
        { title: 'Heading 3', value: 'h3' },
        { title: 'Heading 4', value: 'h4' },
        { title: 'Quote', value: 'blockquote' },
      ],
      lists: [
        { title: 'Bulleted list', value: 'bullet' },
        { title: 'Numbered list', value: 'number' },
      ],
      marks: {
        decorators: [
          { title: 'Bold', value: 'strong' },
          { title: 'Italic', value: 'em' },
          { title: 'Underline', value: 'underline' },
          { title: 'Code', value: 'code' },
        ],
        annotations: [
          {
            name: 'link',
            type: 'object',
            title: 'Link',
            fields: [
              defineField({
                name: 'href',
                type: 'url',
                title: 'URL',
                validation: (rule) =>
                  rule.required().uri({ scheme: ['http', 'https', 'mailto', 'tel'], allowRelative: true }),
              }),
              defineField({ name: 'blank', type: 'boolean', title: 'Open in a new tab', initialValue: false }),
            ],
          },
        ],
      },
    }),
    defineArrayMember({
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({ name: 'alt', type: 'string', title: 'Alternative text', description: 'Describe the image for screen readers and search engines.' }),
        defineField({ name: 'caption', type: 'string', title: 'Caption' }),
      ],
    }),
    defineArrayMember({
      name: 'callout',
      type: 'object',
      title: 'Callout box',
      fields: [
        defineField({
          name: 'tone',
          type: 'string',
          title: 'Style',
          options: { list: [{ title: 'Tip', value: 'tip' }, { title: 'Note', value: 'note' }, { title: 'Warning', value: 'warning' }], layout: 'radio' },
          initialValue: 'tip',
        }),
        defineField({ name: 'text', type: 'text', title: 'Text', rows: 3, validation: (rule) => rule.required() }),
      ],
      preview: { select: { title: 'text', subtitle: 'tone' } },
    }),
    defineArrayMember({
      name: 'ctaButton',
      type: 'object',
      title: 'Button',
      fields: [
        defineField({ name: 'label', type: 'string', title: 'Button text', validation: (rule) => rule.required() }),
        defineField({ name: 'url', type: 'string', title: 'Link', description: 'A full web address, or a page on this site such as /#contact', validation: (rule) => rule.required() }),
      ],
      preview: { select: { title: 'label', subtitle: 'url' } },
    }),
  ],
});
