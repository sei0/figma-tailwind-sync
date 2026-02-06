# Figma Tailwind Sync

Bidirectional sync between Figma and Tailwind CSS v4.

## Features

### Export (Figma → Tailwind)
- Variables → `@theme` CSS custom properties
  - Colors (OKLCH format)
  - Spacing (rem)
  - Radius (rem)
- Text Styles → Composite text tokens
  - Font size, line height, letter spacing, font weight
  - Auto font-family grouping

### Import (Tailwind → Figma)
- Parse `@theme` CSS and create:
  - Figma Variable Collections (Colors, Spacing, Radius)
  - Figma Text Styles with proper font loading

## Installation

1. Download or clone this repository
2. Open Figma Desktop
3. Go to `Plugins` → `Development` → `Import plugin from manifest...`
4. Select the `manifest.json` file

## Usage

### Export Mode
1. Run the plugin
2. Select what to export (All / Variables / Text Styles)
3. Click "Copy" or "Download"
4. Paste into your Tailwind CSS file

### Import Mode
1. Switch to "Import" mode
2. Paste your `@theme` CSS
3. Select what to import
4. Click "Import to Figma"

## Example CSS

```css
@theme {
  --color-primary: oklch(60.0% 0.150 250.0);
  --color-secondary: oklch(70.0% 0.120 180.0);
  
  --spacing-4: 1rem;
  --spacing-8: 2rem;
  
  --radius-md: 0.5rem;
  
  --font-pretendard: "Pretendard", ui-sans-serif, system-ui, sans-serif;
  
  --text-body-14-regular: 0.875rem;
  --text-body-14-regular--line-height: 1.25rem;
  --text-body-14-regular--font-weight: 400;
}

.text-body-14-regular {
  font-family: var(--font-pretendard);
}
```

## License

MIT
