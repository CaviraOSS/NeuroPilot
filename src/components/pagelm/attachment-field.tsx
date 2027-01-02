import { FileUp, Paperclip } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import './attachment-field.css';

export function AttachmentField({ filename, hint, ...props }: Omit<ComponentPropsWithoutRef<'input'>, 'type'> & {
  filename?: string;
  hint: string;
}) {
  const Mark = filename ? Paperclip : FileUp;
  return (
    <span className="pg-attachment" data-disabled={props.disabled || undefined}>
      <Mark size={18} strokeWidth={1.5} aria-hidden="true" />
      <span className="pg-attachment__copy">
        <strong>{filename || 'Choose a file'}</strong>
        <small>{hint}</small>
      </span>
      {filename && <span aria-hidden="true" className="pg-attachment__action">Replace</span>}
      <input {...props} type="file" />
    </span>
  );
}
