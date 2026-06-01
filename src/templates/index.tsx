import React from 'react';
import type { ReceiptTemplateProps } from './types';
import ModernTemplate from './ModernTemplate';
import TraditionalTemplate from './TraditionalTemplate';
import CBSETemplate from './CBSETemplate';

export function renderTemplate(templateId: string, props: ReceiptTemplateProps): React.JSX.Element {
  switch (templateId) {
    case 'modern':
      return <ModernTemplate {...props} />;
    case 'traditional':
      return <TraditionalTemplate {...props} />;
    case 'cbse':
      return <CBSETemplate {...props} />;
    default:
      return <ModernTemplate {...props} />;
  }
}

export { ModernTemplate, TraditionalTemplate, CBSETemplate };
export { TEMPLATES } from './types';
