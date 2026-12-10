import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title
      ? `${title} | Hassle-Free Visa Assistance`
      : 'Hassle-Free Visa Assistance';
  }, [title]);
}
