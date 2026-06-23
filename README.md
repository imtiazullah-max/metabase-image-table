# Image Table for Metabase

A custom visualization plugin for Metabase that displays image URL columns in either a table or gallery layout.

Use it for product catalogs, image QA, thumbnails, avatars, logos, posters, listing previews, or any query result where one column contains image URLs.

## Requirements

- Metabase Pro or Enterprise with custom visualizations enabled
- Metabase `>=1.62.0`
- Node.js `>=22` for local development/builds

## Data Requirements

The query must return at least one row. One column should contain `http` or `https` image URLs.

Recommended shape:

| image_url | title | category | score |
| --- | --- | --- | ---: |
| `https://example.com/image-1.jpg` | Example image | Demo | 98 |

If no image column is selected in settings, the visualization looks for a column name containing words like `image`, `photo`, `thumbnail`, `avatar`, `logo`, `poster`, or `cover`.

## Features

- Table and gallery views
- Configurable image size, shape, and fit
- Optional row numbers
- Optional display of other query columns
- Configurable gallery column count
- Broken-image placeholders
- Light and dark theme-aware styling

## Install

Download the latest `.tgz` bundle from the repository's [Releases](https://github.com/imtiazullah-max/metabase-image-table/releases). The bundle is attached to each release; it is not committed to the source tree.

In Metabase:

1. Go to **Admin > Settings > Custom visualizations > Manage visualizations**.
2. Click **Add**.
3. Upload the `.tgz` bundle.
4. Add a question to a dashboard and select **Image Table** as the visualization.

## Development

Install dependencies:

```bash
npm install
```

Run type-checks:

```bash
npm run type-check
```

Build and package the plugin:

```bash
npm run build
```

The build writes `image-table-<version>.tgz` to the project root. Upload that file to Metabase.

## License

MIT
