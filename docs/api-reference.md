# API Reference

All tools return a text result. Errors are returned as `BookStack error: ...`.

## Read tools

`bookstack_search`, `bookstack_list`, and `bookstack_get` share output-control parameters:

| Parameter | Type     | Default                             | Description                                                                                |
| --------- | -------- | ----------------------------------- | ------------------------------------------------------------------------------------------ |
| `view`    | string   | `summary` for lists, `full` for get | `OutputView`: `summary` (preset fields), `full` (all fields), or `raw` (original response) |
| `fields`  | string[] | view preset                         | Only include these top-level fields. Overrides the view preset.                            |
| `omit`    | string[] | none                                | Exclude these top-level fields.                                                            |
| `format`  | string   | `jsonl` for lists, `json` for get   | `OutputFormat`: `json`, `jsonl`, `csv`, or `table`                                         |
| `pretty`  | boolean  | `false`                             | Indent JSON output.                                                                        |

Plural array parameters accept singular aliases: `filter` for `filters`, `type` for `types`, `field` for `fields`, `omitted` for `omit`, `tag` for `tags`, and `book` for `books`.

Structured output uses a metadata envelope:

```json
{
    "meta": {
        "entity": "book",
        "total": 1,
        "count": 100,
        "offset": 0,
        "returned": 1,
        "truncated": false,
        "omitted": 0
    },
    "items": [{ "id": 1, "name": "Alpha" }]
}
```

`jsonl` writes the metadata as the first line, then one item per line. `csv` and `table` write a metadata line before the rows. Truncation happens at item boundaries: `max_items` on search and list, and the configured `bookstackTools.maxChars`, reduce `returned` and set `truncated` plus `omitted`. `view=raw` bypasses the envelope and returns the original BookStack response.

Summary presets:

| Entity  | Fields                                |
| ------- | ------------------------------------- |
| book    | `id`, `name`                          |
| chapter | `id`, `name`, `book_id`               |
| page    | `id`, `name`, `book_id`, `chapter_id` |
| shelf   | `id`, `name`                          |

Search summaries use `id`, `name`, and `type`; `preview_html` is omitted.

### `bookstack_search`

Search BookStack content with optional type filters.

| Parameter   | Type     | Required | Description                            |
| ----------- | -------- | -------- | -------------------------------------- |
| `query`     | string   | yes      | BookStack search query                 |
| `types`     | string[] | no       | `book`, `chapter`, and/or `page`       |
| `page`      | integer  | no       | Result page, starting at 1             |
| `count`     | integer  | no       | Results per page, 1-100, default 20    |
| `max_items` | integer  | no       | Maximum items to return after fetching |

Defaults: `view=summary`, `format=jsonl`.

Endpoint: `GET /api/search` with BookStack's `{type:...}` filter.

### `bookstack_list`

List books, chapters, pages, or shelves.

| Parameter   | Type     | Required | Description                                        |
| ----------- | -------- | -------- | -------------------------------------------------- |
| `entity`    | string   | yes      | `book`, `chapter`, `page`, or `shelf`              |
| `count`     | integer  | no       | Records to return, max 500, default 100            |
| `offset`    | integer  | no       | Records to skip                                    |
| `sort`      | string   | no       | Sort field, optionally prefixed with `+` or `-`    |
| `filters`   | string[] | no       | `field[:op]=value` entries, e.g. `name:like=%cat%` |
| `max_items` | integer  | no       | Maximum items to return after fetching             |

Defaults: `view=summary`, `format=jsonl` with minimal fields.

### `bookstack_get`

Read one entity by id. Page reads include `html`, `raw_html`, and `markdown` when present.

| Parameter | Type    | Required |
| --------- | ------- | -------- |
| `entity`  | string  | yes      |
| `id`      | integer | yes      |

Defaults: `view=full`, `format=json`. Use `fields` or `omit` to drop `html` or `raw_html`.

### `bookstack_export`

Export a book, chapter, or page.

| Parameter | Type    | Required | Description                                      |
| --------- | ------- | -------- | ------------------------------------------------ |
| `entity`  | string  | yes      | `book`, `chapter`, or `page`                     |
| `id`      | integer | yes      | Entity id                                        |
| `format`  | string  | yes      | `html`, `plaintext`, `markdown`, `pdf`, or `zip` |

Text formats return the full text. `pdf` and `zip` return base64. Exports use `bookstackTools.maxExportChars` and are never silently truncated. Shelves have no export endpoint.

## Write tools

### `bookstack_create`

Create a book, chapter, page, or shelf.

| Field                             | Used by                                                 |
| --------------------------------- | ------------------------------------------------------- |
| `name`                            | all entities; required                                  |
| `description`, `description_html` | book, chapter, shelf                                    |
| `tags`                            | all entities                                            |
| `book_id`                         | chapter (required), page (required unless `chapter_id`) |
| `chapter_id`                      | page (required unless `book_id`)                        |
| `html`, `markdown`                | page; one is required                                   |
| `priority`                        | chapter, page                                           |
| `changelog`                       | page (1-180 characters)                                 |
| `books`                           | shelf; ordered book ids                                 |
| `default_template_id`             | book, chapter                                           |

### `bookstack_update`

Update one entity by id. Only provided fields change. Updating a chapter `book_id` or a page `book_id`/`chapter_id` moves it. Requires at least one field.

### `bookstack_delete`

Delete one entity by id. BookStack normally moves it to the recycle bin.

| Parameter | Type    | Required |
| --------- | ------- | -------- |
| `entity`  | string  | yes      |
| `id`      | integer | yes      |

## Tool configuration

`BookstackToolConfig` is separate from the client `BookstackConfig`. It contains `maxChars` for normal tool output and `maxExportChars` for text and base64 exports. The client config also accepts `cacheTtlMs` and `cacheMaxPageDetails`; both default from the client package. The packages are constructed as `(client, toolConfig)`.

## Image uploads

BookStack supports cover image uploads through `multipart/form-data`. This server does not expose image upload; use the BookStack UI for covers and attachments.
