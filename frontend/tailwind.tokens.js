// Yule — tokens do design system para o Tailwind.
// Uso no tailwind.config.js:  import yule from './tailwind.tokens.js'  →  theme: { extend: yule }
export default {
      colors: {
        'noite': 'var(--noite)',
        'noite-elevada': 'var(--noite-elevada)',
        'ametista-suave': 'var(--ametista-suave)',
        'linha': 'var(--linha)',
        'contorno': 'var(--contorno)',
        'luar': 'var(--luar)',
        'nevoa': 'var(--nevoa)',
        'ametista': 'var(--ametista)',
        'ouro': 'var(--ouro)',
        'salvia': 'var(--salvia)',
        'brasa': 'var(--brasa)',
        'lua': 'var(--lua)'
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display': ['48px', { lineHeight: '52px', fontWeight: '500' }],
        'titulo': ['32px', { lineHeight: '38px', fontWeight: '500' }],
        'subtitulo': ['22px', { lineHeight: '28px', fontWeight: '600' }],
        'corpo': ['16px', { lineHeight: '26px', fontWeight: '400' }],
        'corpo-pequeno': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'rotulo': ['12px', { lineHeight: '16px', fontWeight: '600' }]
      },
      spacing: {
        '1': 'var(--space-1)',
        '2': 'var(--space-2)',
        '4': 'var(--space-4)',
        '8': 'var(--space-8)'
      },
      borderRadius: {
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'full': 'var(--radius-full)'
      },
}
