import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './src/sanity/schemaTypes';
import { apiVersion, dataset, projectId } from './src/sanity/env';

// Documents that exist exactly once and should not be created, duplicated or deleted from the Studio.
const singletons = ['siteSettings'];

export default defineConfig({
  name: 'default',
  title: 'Dolphin Design Works',
  projectId,
  dataset,
  // The Studio is served by the site itself at dolphindesignworks.com/admin/
  basePath: '/admin',
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            S.listItem().title('Site settings').id('siteSettings').child(S.document().schemaType('siteSettings').documentId('siteSettings')),
            S.divider(),
            ...S.documentTypeListItems().filter((item) => !singletons.includes(item.getId() ?? '')),
          ]),
    }),
    visionTool({ defaultApiVersion: apiVersion }),
  ],
  schema: { types: schemaTypes },
  document: {
    newDocumentOptions: (prev, { creationContext }) =>
      creationContext.type === 'global' ? prev.filter((template) => !singletons.includes(template.templateId)) : prev,
    actions: (prev, { schemaType }) =>
      singletons.includes(schemaType) ? prev.filter(({ action }) => action && !['unpublish', 'delete', 'duplicate'].includes(action)) : prev,
  },
});
