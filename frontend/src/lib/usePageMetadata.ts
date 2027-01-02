import { useEffect } from 'react';

export function usePageMetadata(title?: string, description?: string) {
  useEffect(() => {
    if (!title || !description) return;
    const previous = document.title;
    const tags = [...document.querySelectorAll<HTMLMetaElement>(
      'meta[name="description"],meta[property="og:description"],meta[property="og:title"]',
    )];
    const originals = tags.map(tag => tag.content);
    document.title = title + ' | Care & Back';
    tags.forEach(tag => {
      tag.content = tag.getAttribute('property') === 'og:title' ? document.title : description;
    });
    return () => {
      document.title = previous;
      tags.forEach((tag, index) => { tag.content = originals[index]; });
    };
  }, [title, description]);
}
