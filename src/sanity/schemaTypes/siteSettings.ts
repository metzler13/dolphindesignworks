import { defineArrayMember, defineField, defineType } from 'sanity';
import { iconOptions } from './service';

/** A single document holding the homepage copy and business details. */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  groups: [
    { name: 'business', title: 'Business details', default: true },
    { name: 'hero', title: 'Homepage hero' },
    { name: 'about', title: 'About section' },
    { name: 'sections', title: 'Section intros' },
    { name: 'process', title: 'Process steps' },
    { name: 'seo', title: 'Search & social' },
  ],
  fields: [
    // Business details
    defineField({ name: 'name', type: 'string', title: 'Business name', group: 'business', validation: (rule) => rule.required() }),
    defineField({ name: 'owner', type: 'string', title: 'Owner name', group: 'business' }),
    defineField({ name: 'email', type: 'string', group: 'business', validation: (rule) => rule.required().email() }),
    defineField({ name: 'phone', type: 'string', title: 'Phone', description: 'As shown on the site, for example 614.524.4430', group: 'business', validation: (rule) => rule.required() }),
    defineField({ name: 'location', type: 'string', description: 'For example Pickerington, Ohio', group: 'business' }),
    defineField({ name: 'serviceArea', type: 'string', description: 'For example Serving Columbus & Central Ohio', group: 'business' }),
    defineField({ name: 'areaServed', type: 'array', title: 'Areas served', of: [defineArrayMember({ type: 'string' })], options: { layout: 'tags' }, group: 'business', description: 'Used in the structured data Google reads.' }),
    defineField({ name: 'facebook', type: 'url', title: 'Facebook page', group: 'business' }),
    defineField({ name: 'facebookHandle', type: 'string', title: 'Facebook handle', group: 'business' }),

    // Hero
    defineField({ name: 'heroEyebrow', type: 'string', title: 'Small text above the headline', group: 'hero' }),
    defineField({ name: 'heroAccent', type: 'string', title: 'Headline, highlighted word', description: 'Shown in orange, for example Affordable', group: 'hero' }),
    defineField({ name: 'heroTitle', type: 'string', title: 'Headline', description: 'For example Web Design', group: 'hero' }),
    defineField({ name: 'heroSubtitle', type: 'string', title: 'Headline, second line', group: 'hero' }),
    defineField({ name: 'heroText', type: 'text', title: 'Intro paragraph', rows: 4, group: 'hero' }),
    defineField({ name: 'heroPoints', type: 'array', title: 'Checkmark list', of: [defineArrayMember({ type: 'string' })], group: 'hero' }),

    // About
    defineField({ name: 'aboutHeading', type: 'string', title: 'Heading', group: 'about' }),
    defineField({ name: 'aboutParagraphs', type: 'array', title: 'Paragraphs', of: [defineArrayMember({ type: 'text', rows: 4 })], group: 'about' }),
    defineField({ name: 'aboutBadgeNumber', type: 'string', title: 'Badge number', description: 'For example 35+', group: 'about' }),
    defineField({ name: 'aboutBadgeLabel', type: 'string', title: 'Badge label', description: 'For example years in IT', group: 'about' }),

    // Section intros
    defineField({ name: 'servicesHeading', type: 'string', title: 'Services heading', group: 'sections' }),
    defineField({ name: 'servicesText', type: 'text', title: 'Services intro', rows: 3, group: 'sections' }),
    defineField({ name: 'processHeading', type: 'string', title: 'Process heading', group: 'sections' }),
    defineField({ name: 'processText', type: 'text', title: 'Process intro', rows: 3, group: 'sections' }),
    defineField({ name: 'projectsHeading', type: 'string', title: 'Projects heading', group: 'sections' }),
    defineField({ name: 'projectsText', type: 'text', title: 'Projects intro', rows: 3, group: 'sections' }),
    defineField({ name: 'testimonialsHeading', type: 'string', title: 'Testimonials heading', group: 'sections' }),
    defineField({ name: 'testimonialsText', type: 'text', title: 'Testimonials intro', rows: 3, group: 'sections' }),
    defineField({ name: 'contactHeading', type: 'string', title: 'Contact heading', group: 'sections' }),
    defineField({ name: 'contactText', type: 'text', title: 'Contact intro', rows: 3, group: 'sections' }),
    defineField({ name: 'whyChooseHeading', type: 'string', title: '"Why choose us" heading', group: 'sections' }),
    defineField({ name: 'whyChoose', type: 'array', title: '"Why choose us" list', of: [defineArrayMember({ type: 'string' })], group: 'sections' }),

    // Process steps
    defineField({
      name: 'processSteps',
      type: 'array',
      title: 'Process steps',
      group: 'process',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'processStep',
          fields: [
            defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'icon', type: 'string', options: { list: iconOptions }, initialValue: 'pencil' }),
            defineField({ name: 'text', type: 'text', rows: 4 }),
            defineField({ name: 'points', type: 'array', title: 'Bullet points', of: [defineArrayMember({ type: 'string' })] }),
          ],
          preview: { select: { title: 'title', subtitle: 'text' } },
        }),
      ],
    }),

    // SEO
    defineField({ name: 'seoTitle', type: 'string', title: 'Homepage search title', group: 'seo', validation: (rule) => rule.max(70).warning('Titles over about 60 characters get cut off in Google.') }),
    defineField({ name: 'seoDescription', type: 'text', title: 'Homepage meta description', rows: 3, group: 'seo', validation: (rule) => rule.max(300) }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
});
