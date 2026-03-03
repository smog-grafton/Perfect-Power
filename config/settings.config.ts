import { Settings } from './types';

export const APP_SETTINGS: Settings = {
  layout: '',
  container: 'fixed',
  theme: {
    // Approximate primary color taken from the Perfect Power logo
    primaryColor: '#661615',
    faviconDataUrl: null,
  },
  layouts: {
    demo1: {
      sidebarCollapse: false,
      sidebarTheme: 'light',
    },
    demo2: {
      headerSticky: true,
      headerStickyOffset: 200,
    },
    demo5: {
      headerSticky: true,
      headerStickyOffset: 200,
    },
    demo7: {
      headerSticky: true,
      headerStickyOffset: 200,
    },
    demo9: {
      headerSticky: true,
      headerStickyOffset: 200,
    },
  },
};
